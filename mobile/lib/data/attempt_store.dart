import 'dart:convert';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Serializes writes so an older answer cannot overwrite a newer snapshot.
class AttemptStore {
  AttemptStore(this.key, {this.storage = const FlutterSecureStorage()});
  final String key;
  final FlutterSecureStorage storage;
  Future<void> _pending = Future.value();

  Future<void> _queue(Future<void> Function() action) {
    final next = _pending.then((_) => action());
    _pending = next.catchError((Object _) {});
    return next;
  }

  Future<void> save(Map<String, dynamic> draft) {
    final snapshot = jsonEncode(draft);
    return _queue(() => storage.write(key: key, value: snapshot));
  }

  Future<Map<String, dynamic>?> read() async {
    await _pending;
    final raw = await storage.read(key: key);
    if (raw == null) return null;
    try {
      final draft = Map<String, dynamic>.from(jsonDecode(raw));
      final attempt = draft['attempt'] as Map;
      if (draft['version'] != 1 ||
          attempt['attempt_id'] == null ||
          (attempt['questions'] as List).isEmpty ||
          attempt['test'] is! Map ||
          draft['answers'] is! Map ||
          draft['marked'] is! List ||
          draft['index'] is! int) {
        throw const FormatException();
      }
      for (final key in (draft['answers'] as Map).keys) {
        int.parse('$key');
      }
      for (final mark in draft['marked']) {
        if (mark is! int) throw const FormatException();
      }
      for (final question in attempt['questions']) {
        int.parse('${question['id']}');
      }
      final started = DateTime.parse(draft['started']);
      final deadline = DateTime.parse(draft['deadline']);
      if (!deadline.isAfter(started)) throw const FormatException();
      return draft;
    } catch (_) {
      throw const FormatException(
        'Saved practice could not be read. Clear it to start another test.',
      );
    }
  }

  Future<void> clear() => _queue(() => storage.delete(key: key));
}
