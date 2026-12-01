import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gate_nexus/data/nexus_api.dart';
import 'package:gate_nexus/screens/nexus_app.dart';

void main() {
  setUpAll(() async {
    final loader = FontLoader('Inter')
      ..addFont(rootBundle.load('assets/Inter.ttf'));
    await loader.load();
    final icons = FontLoader('MaterialIcons')
      ..addFont(rootBundle.load('fonts/MaterialIcons-Regular.otf'));
    await icons.load();
  });
  testWidgets('mobile screens have reviewed visual baselines', (tester) async {
    tester.view.physicalSize = const Size(390, 844);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final api = NexusApi();
    addTearDown(api.dispose);
    rootBundle.evict('assets/syllabus.json');
    await tester.pumpWidget(NexusApp(api: api, restoreSession: false));
    await tester.pumpAndSettle();
    await expectLater(
      find.byType(MaterialApp),
      matchesGoldenFile('goldens/sign-in.png'),
    );
    await tester.ensureVisible(find.text('Explore the demo'));
    await tester.tap(find.text('Explore the demo'));
    await tester.pumpAndSettle();
    for (final tab in ['Home', 'Planner', 'Syllabus', 'Tests', 'Library']) {
      await tester.tap(find.text(tab));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      await expectLater(
        find.byType(MaterialApp),
        matchesGoldenFile('goldens/${tab.toLowerCase()}.png'),
      );
    }
  });
  testWidgets('small phone with enlarged text has no layout overflows', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(320, 640);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    final api = NexusApi()..enterDemo();
    addTearDown(api.dispose);
    rootBundle.evict('assets/syllabus.json');
    await tester.pumpWidget(
      MaterialApp(
        builder: (context, child) => MediaQuery(
          data: MediaQuery.of(
            context,
          ).copyWith(textScaler: const TextScaler.linear(1.5)),
          child: child!,
        ),
        home: NexusShell(api: api, onLogout: () async {}),
      ),
    );
    await tester.pumpAndSettle();
    for (final tab in ['Home', 'Planner', 'Syllabus', 'Tests', 'Library']) {
      await tester.tap(find.text(tab));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull, reason: 'Overflow on $tab');
    }
  });
}
