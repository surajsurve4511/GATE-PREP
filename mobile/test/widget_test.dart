import 'dart:convert';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gate_nexus/data/nexus_api.dart';
import 'package:gate_nexus/screens/nexus_app.dart';
import 'package:gate_nexus/screens/test_player.dart';

void main() {
  testWidgets(
    'demo navigates all five tabs and updates syllabus progress at phone width',
    (tester) async {
      tester.view.physicalSize = const Size(390, 844);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      final api = NexusApi();
      addTearDown(api.dispose);
      await tester.pumpWidget(NexusApp(api: api, restoreSession: false));
      await tester.pumpAndSettle();
      await tester.ensureVisible(find.text('Explore the demo'));
      await tester.tap(find.text('Explore the demo'));
      await tester.pumpAndSettle();
      expect(find.text('Make today count.'), findsOneWidget);
      await tester.tap(find.text('Planner'));
      await tester.pumpAndSettle();
      expect(find.text('9:00 AM – 10:30 AM'), findsOneWidget);
      await tester.tap(find.text('Syllabus'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Probability and Statistics'));
      await tester.pumpAndSettle();
      final topic = find.text('Counting (permutation and combinations)');
      await tester.ensureVisible(topic);
      await tester.tap(topic);
      await tester.pumpAndSettle();
      expect(
        api.demoProgress['DA1-Counting (permutation and combinations)'],
        true,
      );
      await tester.tap(find.text('Tests'));
      await tester.pumpAndSettle();
      expect(find.text('Start practice'), findsOneWidget);
      await tester.tap(find.text('Library'));
      await tester.pumpAndSettle();
      expect(find.text('Study Documents'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );
  testWidgets('test player submits MCQ, MSQ and NAT answers and shows score', (
    tester,
  ) async {
    final api = NexusApi()..enterDemo();
    addTearDown(api.dispose);
    final attempt = await api.start(0);
    await tester.pumpWidget(
      MaterialApp(
        home: TestPlayer(api: api, attempt: attempt),
      ),
    );
    await tester.pumpAndSettle();
    await tester.tap(find.text('B. 1'));
    await tester.pump();
    await tester.scrollUntilVisible(find.text('Save & next'), 200);
    await tester.tap(find.text('Save & next'));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('A. 2'));
    await tester.tap(find.text('A. 2'));
    await tester.tap(find.text('B. 3'));
    await tester.pump();
    await tester.scrollUntilVisible(find.text('Save & next'), 200);
    await tester.tap(find.text('Save & next'));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.byType(TextFormField));
    await tester.enterText(find.byType(TextFormField), '0.25');
    await tester.pump();
    await tester.scrollUntilVisible(
      find.text('Finish test'),
      200,
      scrollable: find.byType(Scrollable).first,
    );
    await tester.tap(find.text('Finish test'));
    await tester.pumpAndSettle();
    await tester.tap(find.text('Submit test'));
    await tester.pumpAndSettle();
    expect(find.text('3.0 / 3'), findsOneWidget);
    expect(find.text('100% accuracy'), findsOneWidget);
  });
  testWidgets(
    'restored expired attempt submits saved answers without resetting timer',
    (tester) async {
      final api = NexusApi()..enterDemo();
      addTearDown(api.dispose);
      final attempt = await api.start(0);
      final now = DateTime.now();
      await tester.pumpWidget(
        MaterialApp(
          home: TestPlayer(
            api: api,
            attempt: attempt,
            draft: {
              'started': now
                  .subtract(const Duration(minutes: 6))
                  .toIso8601String(),
              'deadline': now
                  .subtract(const Duration(minutes: 1))
                  .toIso8601String(),
              'answers': {
                '1': 'B',
                '2': ['A', 'B'],
                '3': '0.25',
              },
              'marked': [2],
              'index': 2,
            },
          ),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Your scorecard'), findsOneWidget);
      expect(find.text('3.0 / 3'), findsOneWidget);
      expect(tester.takeException(), isNull);
    },
  );
  testWidgets('restored running attempt keeps answer and review mark', (
    tester,
  ) async {
    final api = NexusApi()..enterDemo();
    addTearDown(api.dispose);
    final attempt = await api.start(0);
    final now = DateTime.now();
    await tester.pumpWidget(
      MaterialApp(
        home: TestPlayer(
          api: api,
          attempt: attempt,
          draft: {
            'started': now
                .subtract(const Duration(minutes: 3))
                .toIso8601String(),
            'deadline': now.add(const Duration(minutes: 2)).toIso8601String(),
            'answers': {'1': 'B'},
            'marked': [1],
            'index': 0,
          },
        ),
      ),
    );
    await tester.pumpAndSettle();
    expect(find.text('1 ★'), findsOneWidget);
    final tile = tester.widget<CheckboxListTile>(
      find.widgetWithText(CheckboxListTile, 'B. 1'),
    );
    expect(tile.value, isTrue);
    expect(find.text('5:00'), findsNothing);
    expect(tester.takeException(), isNull);
  });
  testWidgets(
    'restored completed server attempt opens scorecard without resubmitting',
    (tester) async {
      FlutterSecureStorage.setMockInitialValues({});
      final demo = NexusApi()..enterDemo();
      final attempt = await demo.start(0);
      demo.dispose();
      var submissions = 0;
      final api = NexusApi(
        baseUrl: 'https://example.test/api',
        client: MockClient((request) async {
          if (request.method == 'POST') submissions++;
          return http.Response(
            jsonEncode({
              'attempt': {
                'status': 'completed',
                'score': 2,
                'total_marks': 3,
                'accuracy': 67,
              },
              'questions': [],
            }),
            200,
          );
        }),
      )..user = {'id': 'student'};
      addTearDown(api.dispose);
      final now = DateTime.now();
      final draft = <String, dynamic>{
        'version': 1,
        'attempt': attempt,
        'started': now.subtract(const Duration(minutes: 6)).toIso8601String(),
        'deadline': now.subtract(const Duration(minutes: 1)).toIso8601String(),
        'answers': {'1': 'B'},
        'marked': <int>[],
        'index': 0,
      };
      await api.attemptStore!.save(draft);
      await tester.pumpWidget(
        MaterialApp(
          home: TestPlayer(api: api, attempt: attempt, draft: draft),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Your scorecard'), findsOneWidget);
      expect(find.text('2 / 3'), findsOneWidget);
      expect(submissions, 0);
      expect(await api.attemptStore!.read(), isNull);
      expect(tester.takeException(), isNull);
    },
  );
  testWidgets(
    'Tests page restores saved practice and requires confirmation to discard',
    (tester) async {
      FlutterSecureStorage.setMockInitialValues({});
      final sample = NexusApi()..enterDemo();
      final attempt = await sample.start(0);
      sample.dispose();
      final api = NexusApi(
        baseUrl: 'https://example.test/api',
        client: MockClient((_) async => http.Response('[]', 200)),
      )..user = {'id': 'student'};
      addTearDown(api.dispose);
      final now = DateTime.now();
      await api.attemptStore!.save({
        'version': 1,
        'attempt': attempt,
        'started': now.toIso8601String(),
        'deadline': now.add(const Duration(minutes: 5)).toIso8601String(),
        'answers': {'1': 'B'},
        'marked': <int>[],
        'index': 0,
      });
      await tester.pumpWidget(
        MaterialApp(
          home: Scaffold(body: TestsPage(api: api)),
        ),
      );
      await tester.pumpAndSettle();
      expect(find.text('Resume practice'), findsOneWidget);
      await tester.tap(find.text('Discard saved practice'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Keep practice'));
      await tester.pumpAndSettle();
      expect(await api.attemptStore!.read(), isNotNull);
      await tester.tap(find.text('Discard saved practice'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Discard'));
      await tester.pumpAndSettle();
      expect(find.text('Resume practice'), findsNothing);
      expect(await api.attemptStore!.read(), isNull);
    },
  );
  testWidgets('sign-in validates missing credentials', (tester) async {
    final api = NexusApi();
    addTearDown(api.dispose);
    await tester.pumpWidget(NexusApp(api: api, restoreSession: false));
    await tester.pumpAndSettle();
    await tester.ensureVisible(find.text('Sign in'));
    await tester.tap(find.text('Sign in'));
    await tester.pumpAndSettle();
    expect(find.text('Enter a valid email address'), findsOneWidget);
    expect(find.text('Use at least 6 characters'), findsOneWidget);
  });
}
