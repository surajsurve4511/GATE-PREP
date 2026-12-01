import 'dart:async';
import 'attempt_store.dart';
import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;

class ApiException implements Exception {
  final String message;
  final int? status;
  const ApiException(this.message, [this.status]);
  @override
  String toString() => message;
}

class NexusApi {
  NexusApi({
    http.Client? client,
    this.baseUrl = const String.fromEnvironment('API_BASE_URL'),
  }) : client = client ?? http.Client();
  final http.Client client;
  final String baseUrl;
  final storage = const FlutterSecureStorage();
  String? token, refreshToken;
  Map<String, dynamic>? user;
  bool demo = false;
  AttemptStore? _attemptStore;
  AttemptStore? get attemptStore {
    if (demo || user?['id'] == null) return null;
    final key =
        'nexus_attempt_${base64Url.encode(utf8.encode('$baseUrl|${user!['id']}'))}';
    if (_attemptStore?.key != key) _attemptStore = AttemptStore(key);
    return _attemptStore;
  }

  final Map<String, bool> demoProgress = {};
  bool get configured => Uri.tryParse(baseUrl)?.hasAuthority == true;
  Uri uri(String path) =>
      Uri.parse('${baseUrl.replaceAll(RegExp(r'/+$'), '')}$path');

  Future<dynamic> request(
    String path, {
    Map<String, dynamic>? body,
    bool retry = true,
  }) async {
    if (!configured) {
      throw const ApiException(
        'No server configured. Use the demo, or build with API_BASE_URL.',
      );
    }
    if (kReleaseMode && uri(path).scheme != 'https') {
      throw const ApiException(
        'A secure HTTPS server is required for release builds.',
      );
    }
    try {
      final headers = {
        'Content-Type': 'application/json',
        if (token != null) 'Authorization': 'Bearer $token',
      };
      final response =
          await (body == null
                  ? client.get(uri(path), headers: headers)
                  : client.post(
                      uri(path),
                      headers: headers,
                      body: jsonEncode(body),
                    ))
              .timeout(const Duration(seconds: 20));
      if (response.statusCode == 401 &&
          retry &&
          refreshToken != null &&
          path != '/auth/refresh') {
        final data = await request(
          '/auth/refresh',
          body: {'refreshToken': refreshToken},
          retry: false,
        );
        token = data['accessToken'];
        await save();
        return request(path, body: body, retry: false);
      }
      dynamic data;
      try {
        data = jsonDecode(response.body);
      } catch (_) {
        throw const ApiException('The server returned an unreadable response.');
      }
      if (response.statusCode >= 400) {
        throw ApiException(
          data is Map
              ? '${data['error'] ?? 'Request failed'}'
              : 'Request failed',
          response.statusCode,
        );
      }
      return data;
    } on TimeoutException {
      throw const ApiException('The server took too long. Please try again.');
    } on http.ClientException {
      throw const ApiException(
        'Cannot reach GATE Nexus. Check your connection and server.',
      );
    }
  }

  Future<void> save() => storage.write(
    key: 'nexus_session',
    value: jsonEncode({
      'token': token,
      'refresh': refreshToken,
      'user': user,
      'server': baseUrl,
    }),
  );
  Future<bool> restore() async {
    final raw = await storage.read(key: 'nexus_session');
    if (raw == null) return false;
    try {
      final data = jsonDecode(raw);
      if (data['server'] != baseUrl) return false;
      token = data['token'];
      refreshToken = data['refresh'];
      user = Map<String, dynamic>.from(await request('/auth/me'));
      return user?['role'] == 'STUDENT';
    } catch (_) {
      token = null;
      refreshToken = null;
      user = null;
      return false;
    }
  }

  Future<void> login(String email, String password, {String? name}) async {
    final data = await request(
      name == null ? '/auth/login' : '/auth/register',
      body: {'email': email, 'password': password, 'name': ?name},
      retry: false,
    );
    if (data['user']['role'] != 'STUDENT') {
      throw const ApiException(
        'This mobile version supports student accounts. Use the web app for parent and mentor accounts.',
      );
    }
    token = data['accessToken'];
    refreshToken = data['refreshToken'];
    user = Map<String, dynamic>.from(data['user']);
    demo = false;
    await save();
  }

  void enterDemo() {
    demo = true;
    user = {'name': 'Explorer', 'role': 'STUDENT'};
  }

  Future<void> logout() async {
    try {
      if (!demo && refreshToken != null) {
        await request('/auth/logout', body: {'refreshToken': refreshToken});
      }
    } catch (_) {
      /* Always allow local sign-out. */
    }
    await attemptStore?.clear();
    token = null;
    refreshToken = null;
    user = null;
    demo = false;
    demoProgress.clear();
    await storage.delete(key: 'nexus_session');
  }

  Future<Map<String, dynamic>> progress() async => demo
      ? Map<String, dynamic>.from(demoProgress)
      : Map<String, dynamic>.from(await request('/syllabus/progress'));
  Future<bool> toggle(String id) async {
    if (demo) return demoProgress[id] = !(demoProgress[id] ?? false);
    return (await request(
          '/syllabus/toggle',
          body: {'topic_id': id},
        ))['is_completed'] ==
        true;
  }

  Future<List<dynamic>> schedule() async => demo
      ? [
          {
            'day_type': 'weekday',
            'time_slot': '09:00 – 10:30',
            'block_name': 'Linear Algebra',
            'activity': 'Matrices and determinants',
          },
          {
            'day_type': 'weekday',
            'time_slot': '11:00 – 12:00',
            'block_name': 'Probability',
            'activity': 'Practice questions',
          },
          {
            'day_type': 'weekday',
            'time_slot': '16:00 – 16:30',
            'block_name': 'Review notes',
            'activity': 'Reflect on what you learned',
          },
        ]
      : List<dynamic>.from(await request('/schedule'));
  Future<List<dynamic>> tests() async => demo
      ? [
          {
            'id': 0,
            'title': 'A little practice goes a long way',
            'description': 'Three sample questions to explore the exam flow.',
            'duration_minutes': 5,
            'total_questions': 3,
            'total_marks': 3,
            'stream': 'DA',
            'category': 'SAMPLE',
          },
        ]
      : List<dynamic>.from(await request('/tests'));
  Future<Map<String, dynamic>> start(dynamic id) async => demo
      ? {
          'attempt_id': 0,
          'test': {'title': 'Demo practice', 'duration_minutes': 5},
          'questions': [
            {
              'id': 1,
              'question_text':
                  'What is the determinant of the 2 × 2 identity matrix?',
              'question_type': 'MCQ',
              'marks': 1,
              'options': [
                {'id': 'A', 'text': '0'},
                {'id': 'B', 'text': '1'},
                {'id': 'C', 'text': '2'},
                {'id': 'D', 'text': '4'},
              ],
            },
            {
              'id': 2,
              'question_text':
                  'Which numbers are prime? Select all that apply.',
              'question_type': 'MSQ',
              'marks': 1,
              'options': [
                {'id': 'A', 'text': '2'},
                {'id': 'B', 'text': '3'},
                {'id': 'C', 'text': '4'},
                {'id': 'D', 'text': '9'},
              ],
            },
            {
              'id': 3,
              'question_text':
                  'A fair coin is tossed twice. What is the probability of two heads?',
              'question_type': 'NAT',
              'marks': 1,
              'options': [],
            },
          ],
        }
      : Map<String, dynamic>.from(await request('/tests/$id/start', body: {}));
  Future<Map<String, dynamic>> submit(
    dynamic id,
    Map<int, dynamic> answers,
    int seconds,
  ) async {
    if (demo) {
      double score = 0;
      int correct = 0;
      final expected = {
        1: 'B',
        2: ['A', 'B'],
        3: '0.25',
      };
      for (final e in answers.entries) {
        final good = e.key == 2
            ? e.value is List &&
                  (e.value as List).length == 2 &&
                  (e.value as List).contains('A') &&
                  (e.value as List).contains('B')
            : e.key == 3
            ? double.tryParse('${e.value}') == 0.25
            : e.value == expected[e.key];
        if (good) {
          score++;
          correct++;
        } else if (e.key == 1) {
          score -= 1 / 3;
        }
      }
      return {
        'score': double.parse(score.toStringAsFixed(2)),
        'total_marks': 3,
        'accuracy': answers.isEmpty
            ? 0
            : (correct / answers.length * 100).round(),
        'demo': true,
      };
    }
    return Map<String, dynamic>.from(
      await request(
        '/tests/attempts/$id/submit',
        body: {
          'answers': answers.entries
              .map((e) => {'question_id': e.key, 'user_answer': e.value})
              .toList(),
          'time_taken_seconds': seconds,
        },
      ),
    );
  }

  Future<List<int>> download(String path, {bool retry = true}) async {
    if (!configured) throw const ApiException('No server configured.');
    if (kReleaseMode && uri(path).scheme != 'https') {
      throw const ApiException('A secure HTTPS server is required.');
    }
    try {
      final req = http.Request(
        'GET',
        uri('/library/open?path=${Uri.encodeQueryComponent(path)}'),
      );
      if (token != null) req.headers['Authorization'] = 'Bearer $token';
      final response = await client
          .send(req)
          .timeout(const Duration(seconds: 20));
      if (response.statusCode == 401 && retry && refreshToken != null) {
        await response.stream.drain<void>();
        final data = await request(
          '/auth/refresh',
          body: {'refreshToken': refreshToken},
          retry: false,
        );
        token = data['accessToken'];
        await save();
        return download(path, retry: false);
      }
      if (response.statusCode != 200) {
        await response.stream.drain<void>();
        throw ApiException(
          'Cannot open this file (${response.statusCode}).',
          response.statusCode,
        );
      }
      final bytes = <int>[];
      await for (final chunk in response.stream.timeout(
        const Duration(seconds: 30),
      )) {
        if (bytes.length + chunk.length > 50 * 1024 * 1024) {
          throw const ApiException(
            'This file exceeds the 50 MB mobile download limit.',
          );
        }
        bytes.addAll(chunk);
      }
      return bytes;
    } on TimeoutException {
      throw const ApiException('Download timed out. Please try again.');
    } on http.ClientException {
      throw const ApiException('Download interrupted. Check your connection.');
    }
  }

  void dispose() => client.close();
}

String formatTime(String value) => value.replaceAllMapped(
  RegExp(r'\b(\d{1,2}):(\d{2})(?!\s*[AP]M)', caseSensitive: false),
  (m) {
    final h = int.parse(m[1]!);
    return '${h % 12 == 0 ? 12 : h % 12}:${m[2]} ${h >= 12 ? 'PM' : 'AM'}';
  },
);
