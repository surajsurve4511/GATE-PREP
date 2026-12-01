import 'package:flutter_test/flutter_test.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:gate_nexus/data/attempt_store.dart';
import 'package:gate_nexus/data/nexus_api.dart';

Map<String, dynamic> draft() => {
  'version': 1,
  'attempt': {
    'attempt_id': 7,
    'test': {'title': 'Practice'},
    'questions': [
      {'id': 1},
    ],
  },
  'started': '2026-10-25T10:00:00Z',
  'deadline': '2026-10-25T11:00:00Z',
  'answers': {
    '1': ['A', 'B'],
    '2': '0.25',
  },
  'marked': [1],
  'index': 0,
};
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  setUp(() => FlutterSecureStorage.setMockInitialValues({}));
  test(
    'restores answers, marks and original deadline in a new store',
    () async {
      await AttemptStore('practice').save(draft());
      expect(await AttemptStore('practice').read(), draft());
    },
  );
  test('queued saves and deletion cannot resurrect an old draft', () async {
    final store = AttemptStore('practice');
    final first = store.save(draft());
    final second = store.save({...draft(), 'index': 1});
    final clear = store.clear();
    await Future.wait([first, second, clear]);
    expect(await store.read(), isNull);
  });
  test(
    'drafts are isolated by account and server, demo has no disk draft',
    () async {
      final a = NexusApi(baseUrl: 'https://one.test')..user = {'id': 'one'};
      final b = NexusApi(baseUrl: 'https://one.test')..user = {'id': 'two'};
      final c = NexusApi(baseUrl: 'https://two.test')..user = {'id': 'one'};
      addTearDown(a.dispose);
      addTearDown(b.dispose);
      addTearDown(c.dispose);
      await a.attemptStore!.save(draft());
      expect(await b.attemptStore!.read(), isNull);
      expect(await c.attemptStore!.read(), isNull);
      a.enterDemo();
      expect(a.attemptStore, isNull);
    },
  );
  test(
    'corrupt drafts report an error without silently deleting answers',
    () async {
      FlutterSecureStorage.setMockInitialValues({'practice': '{bad'});
      final store = AttemptStore('practice');
      await expectLater(store.read(), throwsFormatException);
      expect(await const FlutterSecureStorage().read(key: 'practice'), '{bad');
      await store.clear();
      expect(await store.read(), isNull);
    },
  );
}
