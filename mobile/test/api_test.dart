import 'dart:convert';
import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:gate_nexus/data/nexus_api.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));
  test(
    'refreshes an expired access token and retries the authenticated request',
    () async {
      int calls = 0;
      final api =
          NexusApi(
              baseUrl: 'https://example.test/api',
              client: MockClient((r) async {
                if (r.url.path.endsWith('/auth/refresh')) {
                  expect(jsonDecode(r.body)['refreshToken'], 'refresh');
                  return http.Response('{"accessToken":"new"}', 200);
                }
                calls++;
                return r.headers['Authorization'] == 'Bearer new'
                    ? http.Response('{"topic":true}', 200)
                    : http.Response('{"error":"expired"}', 401);
              }),
            )
            ..token = 'old'
            ..refreshToken = 'refresh';
      addTearDown(api.dispose);
      expect(await api.progress(), {'topic': true});
      expect(calls, 2);
      expect(api.token, 'new');
    },
  );
  test('submits existing backend answer contract', () async {
    final api = NexusApi(
      baseUrl: 'https://example.test/api',
      client: MockClient((r) async {
        expect(r.url.path, '/api/tests/attempts/7/submit');
        final body = jsonDecode(r.body);
        expect(body['answers'], [
          {
            'question_id': 2,
            'user_answer': ['A', 'B'],
          },
        ]);
        expect(body['time_taken_seconds'], 60);
        return http.Response('{"score":1}', 200);
      }),
    );
    addTearDown(api.dispose);
    expect(
      (await api.submit(7, {
        2: ['A', 'B'],
      }, 60))['score'],
      1,
    );
  });
  test(
    'reports API failures rather than replacing them with sample data',
    () async {
      final api = NexusApi(
        baseUrl: 'https://example.test/api',
        client: MockClient(
          (r) async => http.Response('{"error":"Unavailable"}', 503),
        ),
      );
      addTearDown(api.dispose);
      expect(api.schedule(), throwsA(isA<ApiException>()));
    },
  );
  test(
    'downloads files with bearer auth without putting credentials in URLs',
    () async {
      final api = NexusApi(
        baseUrl: 'https://example.test/api',
        client: MockClient((r) async {
          expect(r.headers['Authorization'], 'Bearer token');
          expect(r.url.queryParameters, {'path': '/notes/a b.pdf'});
          return http.Response.bytes([37, 80, 68, 70], 200);
        }),
      )..token = 'token';
      addTearDown(api.dispose);
      expect(await api.download('/notes/a b.pdf'), [37, 80, 68, 70]);
    },
  );
  test('formats midnight, noon and already formatted schedule slots', () {
    expect(formatTime('00:00 – 12:30'), '12:00 AM – 12:30 PM');
    expect(formatTime('16:00 – 17:30'), '4:00 PM – 5:30 PM');
    expect(formatTime('9:00 AM – 10:30 AM'), '9:00 AM – 10:30 AM');
  });
  test('demo scoring applies MCQ deduction and exact MSQ matching', () async {
    final api = NexusApi()..enterDemo();
    addTearDown(api.dispose);
    final r = await api.submit(0, {
      1: 'A',
      2: ['A'],
      3: '0.25',
    }, 60);
    expect(r['score'], 0.67);
    expect(r['accuracy'], 33);
  });
}
