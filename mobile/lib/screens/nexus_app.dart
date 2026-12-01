import 'dart:convert';
import 'dart:io';
import 'package:open_filex/open_filex.dart';
import 'package:path_provider/path_provider.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../data/nexus_api.dart';
import 'test_player.dart';

const ink = Color(0xff19233b),
    muted = Color(0xff68728a),
    brand = Color(0xff6156d9),
    canvas = Color(0xfff5f6fb);

class NexusApp extends StatefulWidget {
  const NexusApp({super.key, required this.api, this.restoreSession = true});
  final NexusApi api;
  final bool restoreSession;
  @override
  State<NexusApp> createState() => _NexusAppState();
}

class _NexusAppState extends State<NexusApp> {
  bool ready = false, signedIn = false;
  @override
  void initState() {
    super.initState();
    boot();
  }

  Future<void> boot() async {
    bool restored = false;
    try {
      if (widget.restoreSession) restored = await widget.api.restore();
    } catch (_) {
      /* Login remains available if keychain is unavailable. */
    }
    if (mounted) {
      setState(() {
        signedIn = restored;
        ready = true;
      });
    }
  }

  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'GATE Nexus',
    debugShowCheckedModeBanner: false,
    theme: ThemeData(
      fontFamily: 'Inter',
      useMaterial3: true,
      scaffoldBackgroundColor: canvas,
      colorScheme: ColorScheme.fromSeed(
        seedColor: brand,
        surface: Colors.white,
      ),
      appBarTheme: const AppBarTheme(
        backgroundColor: canvas,
        foregroundColor: ink,
        centerTitle: false,
      ),
      textTheme: ThemeData.light().textTheme.apply(
        fontFamily: 'Inter',
        bodyColor: ink,
        displayColor: ink,
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(16),
          borderSide: const BorderSide(color: Color(0xffe3e5ee)),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(48, 52),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
        ),
      ),
    ),
    home: !ready
        ? const Scaffold(body: Center(child: CircularProgressIndicator()))
        : signedIn
        ? NexusShell(
            api: widget.api,
            onLogout: () async {
              await widget.api.logout();
              if (mounted) setState(() => signedIn = false);
            },
          )
        : SignIn(
            api: widget.api,
            onLogin: () => setState(() => signedIn = true),
          ),
  );
}

class SignIn extends StatefulWidget {
  const SignIn({super.key, required this.api, required this.onLogin});
  final NexusApi api;
  final VoidCallback onLogin;
  @override
  State<SignIn> createState() => _SignInState();
}

class _SignInState extends State<SignIn> {
  final form = GlobalKey<FormState>();
  final email = TextEditingController(),
      password = TextEditingController(),
      name = TextEditingController();
  bool register = false, busy = false, hidden = true;
  String? error;
  @override
  void dispose() {
    email.dispose();
    password.dispose();
    name.dispose();
    super.dispose();
  }

  Future<void> submit() async {
    if (!form.currentState!.validate()) return;
    setState(() {
      busy = true;
      error = null;
    });
    try {
      await widget.api.login(
        email.text.trim(),
        password.text,
        name: register ? name.text.trim() : null,
      );
      if (mounted) widget.onLogin();
    } catch (e) {
      if (mounted) setState(() => error = e.toString());
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    body: SafeArea(
      child: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(28),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 440),
            child: Form(
              key: form,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Align(
                    alignment: Alignment.centerLeft,
                    child: CircleAvatar(
                      radius: 30,
                      backgroundColor: brand,
                      child: Icon(
                        Icons.school_outlined,
                        color: Colors.white,
                        size: 30,
                      ),
                    ),
                  ),
                  const SizedBox(height: 24),
                  const Text(
                    'GATE NEXUS',
                    style: TextStyle(
                      color: brand,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 3,
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    register
                        ? 'Start your journey.'
                        : 'Your ambition.\nA little closer.',
                    style: const TextStyle(
                      fontSize: 36,
                      fontWeight: FontWeight.w800,
                      height: 1.15,
                    ),
                  ),
                  const SizedBox(height: 16),
                  const Text(
                    'Plan your days. Master your topics.\nBuild confidence for GATE.',
                    style: TextStyle(color: muted, fontSize: 16, height: 1.6),
                  ),
                  const SizedBox(height: 32),
                  if (register) ...[
                    TextFormField(
                      controller: name,
                      decoration: const InputDecoration(labelText: 'Your name'),
                      validator: (v) =>
                          v!.trim().isEmpty ? 'Enter your name' : null,
                    ),
                    const SizedBox(height: 14),
                  ],
                  TextFormField(
                    controller: email,
                    keyboardType: TextInputType.emailAddress,
                    autofillHints: const [AutofillHints.email],
                    decoration: const InputDecoration(
                      labelText: 'Email address',
                      prefixIcon: Icon(Icons.mail_outline),
                    ),
                    validator: (v) =>
                        v != null &&
                            RegExp(
                              r'^[^\s@]+@[^\s@]+\.[^\s@]+$',
                            ).hasMatch(v.trim())
                        ? null
                        : 'Enter a valid email address',
                  ),
                  const SizedBox(height: 14),
                  TextFormField(
                    controller: password,
                    obscureText: hidden,
                    autofillHints: const [AutofillHints.password],
                    decoration: InputDecoration(
                      labelText: 'Password',
                      prefixIcon: const Icon(Icons.lock_outline),
                      suffixIcon: IconButton(
                        tooltip: hidden ? 'Show password' : 'Hide password',
                        onPressed: () => setState(() => hidden = !hidden),
                        icon: Icon(
                          hidden
                              ? Icons.visibility_outlined
                              : Icons.visibility_off_outlined,
                        ),
                      ),
                    ),
                    validator: (v) => v == null || v.length < 6
                        ? 'Use at least 6 characters'
                        : null,
                    onFieldSubmitted: (_) => busy ? null : submit(),
                  ),
                  const SizedBox(height: 20),
                  if (error != null)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 16),
                      child: Text(
                        error!,
                        style: const TextStyle(color: Colors.red),
                      ),
                    ),
                  FilledButton(
                    onPressed: busy ? null : submit,
                    child: Text(
                      busy
                          ? 'Please wait…'
                          : register
                          ? 'Create account'
                          : 'Sign in',
                    ),
                  ),
                  TextButton(
                    onPressed: busy
                        ? null
                        : () => setState(() {
                            register = !register;
                            error = null;
                          }),
                    child: Text(
                      register
                          ? 'Already a member? Sign in'
                          : 'New here? Create an account',
                    ),
                  ),
                  const SizedBox(height: 16),
                  OutlinedButton(
                    onPressed: busy
                        ? null
                        : () {
                            widget.api.enterDemo();
                            widget.onLogin();
                          },
                    child: const Text('Explore the demo'),
                  ),
                  const SizedBox(height: 10),
                  const Text(
                    'Demo uses sample data and does not save to your account.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: muted, fontSize: 12),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

class NexusShell extends StatefulWidget {
  const NexusShell({super.key, required this.api, required this.onLogout});
  final NexusApi api;
  final Future<void> Function() onLogout;
  @override
  State<NexusShell> createState() => _NexusShellState();
}

class _NexusShellState extends State<NexusShell> {
  int tab = 0;
  final titles = ['Home', 'Planner', 'Syllabus', 'Tests', 'Library'];
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text(
        'GATE NEXUS',
        style: TextStyle(
          fontSize: 15,
          fontWeight: FontWeight.w800,
          letterSpacing: 2,
        ),
      ),
      actions: [
        IconButton(
          tooltip: 'Sign out',
          onPressed: () async {
            final ok = await showDialog<bool>(
              context: context,
              builder: (c) => AlertDialog(
                title: const Text('Sign out?'),
                content: const Text(
                  'You can sign in again to continue your preparation.',
                ),
                actions: [
                  TextButton(
                    onPressed: () => Navigator.pop(c, false),
                    child: const Text('Cancel'),
                  ),
                  FilledButton(
                    onPressed: () => Navigator.pop(c, true),
                    child: const Text('Sign out'),
                  ),
                ],
              ),
            );
            if (ok == true) await widget.onLogout();
          },
          icon: const Icon(Icons.logout_rounded),
        ),
      ],
    ),
    body: SafeArea(
      child: Column(
        children: [
          if (widget.api.demo)
            Container(
              width: double.infinity,
              color: const Color(0xffeeebff),
              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 8),
              child: const Text(
                'DEMO PREVIEW · Sample data · Changes reset on sign-out',
                style: TextStyle(fontSize: 11, color: brand),
              ),
            ),
          Expanded(
            child: IndexedStack(
              index: tab,
              children: [
                Home(api: widget.api, go: (i) => setState(() => tab = i)),
                Planner(api: widget.api),
                SyllabusPage(api: widget.api),
                TestsPage(api: widget.api),
                LibraryPage(api: widget.api),
              ],
            ),
          ),
        ],
      ),
    ),
    bottomNavigationBar: NavigationBar(
      selectedIndex: tab,
      onDestinationSelected: (i) => setState(() => tab = i),
      destinations: const [
        NavigationDestination(
          icon: Icon(Icons.home_outlined),
          selectedIcon: Icon(Icons.home_rounded),
          label: 'Home',
        ),
        NavigationDestination(
          icon: Icon(Icons.calendar_month_outlined),
          label: 'Planner',
        ),
        NavigationDestination(
          icon: Icon(Icons.checklist_rounded),
          label: 'Syllabus',
        ),
        NavigationDestination(icon: Icon(Icons.quiz_outlined), label: 'Tests'),
        NavigationDestination(
          icon: Icon(Icons.local_library_outlined),
          label: 'Library',
        ),
      ],
    ),
  );
}

class PageBody extends StatelessWidget {
  const PageBody({
    super.key,
    required this.title,
    required this.subtitle,
    required this.children,
  });
  final String title, subtitle;
  final List<Widget> children;
  @override
  Widget build(BuildContext context) => ListView(
    padding: const EdgeInsets.all(24),
    children: [
      Text(
        title,
        style: const TextStyle(
          fontSize: 30,
          fontWeight: FontWeight.w800,
          letterSpacing: -.7,
        ),
      ),
      const SizedBox(height: 8),
      Text(subtitle, style: const TextStyle(color: muted, height: 1.5)),
      const SizedBox(height: 24),
      ...children,
    ],
  );
}

class Panel extends StatelessWidget {
  const Panel({super.key, required this.child, this.color = Colors.white});
  final Widget child;
  final Color color;
  @override
  Widget build(BuildContext context) => Container(
    margin: const EdgeInsets.only(bottom: 16),
    padding: const EdgeInsets.all(20),
    decoration: BoxDecoration(
      color: color,
      borderRadius: BorderRadius.circular(20),
      border: Border.all(color: const Color(0xffe8eaf2)),
    ),
    child: child,
  );
}

class RemoteView extends StatelessWidget {
  const RemoteView({
    super.key,
    required this.future,
    required this.builder,
    required this.retry,
  });
  final Future<dynamic> future;
  final Widget Function(dynamic) builder;
  final VoidCallback retry;
  @override
  Widget build(BuildContext context) => FutureBuilder<dynamic>(
    future: future,
    builder: (context, s) {
      if (s.connectionState != ConnectionState.done) {
        return const Padding(
          padding: EdgeInsets.all(32),
          child: Center(child: CircularProgressIndicator()),
        );
      }
      if (s.hasError) {
        return Panel(
          child: Column(
            children: [
              const Icon(Icons.cloud_off_outlined, color: muted),
              const SizedBox(height: 12),
              Text('${s.error}', textAlign: TextAlign.center),
              TextButton(onPressed: retry, child: const Text('Try again')),
            ],
          ),
        );
      }
      return builder(s.data);
    },
  );
}

class Home extends StatelessWidget {
  const Home({super.key, required this.api, required this.go});
  final NexusApi api;
  final ValueChanged<int> go;
  @override
  Widget build(BuildContext context) => PageBody(
    title: 'Make today count.',
    subtitle:
        'Welcome, ${api.user?['name'] ?? 'learner'}. Your next step toward GATE.',
    children: [
      Panel(
        color: const Color(0xffeeebff),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Icon(Icons.auto_awesome_outlined, color: brand, size: 30),
            const SizedBox(height: 20),
            const Text(
              'Small steps.\nStrong foundations.',
              style: TextStyle(
                fontSize: 27,
                fontWeight: FontWeight.bold,
                height: 1.2,
              ),
            ),
            const SizedBox(height: 12),
            const Text(
              'Build your daily rhythm with focused practice.',
              style: TextStyle(color: muted),
            ),
            const SizedBox(height: 20),
            FilledButton.icon(
              onPressed: () => go(1),
              icon: const Icon(Icons.arrow_forward_rounded),
              label: const Text('View study plan'),
            ),
          ],
        ),
      ),
      const Text(
        'Your study space',
        style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold),
      ),
      const SizedBox(height: 16),
      for (final e in [
        (
          2,
          Icons.checklist_rounded,
          'One topic at a time',
          'Track your CS and DA syllabus.',
        ),
        (
          3,
          Icons.quiz_outlined,
          'Practice with purpose',
          'Take a test and review your answers.',
        ),
        (
          4,
          Icons.local_library_outlined,
          'Your learning shelf',
          'Browse your study resources.',
        ),
      ])
        Panel(
          child: ListTile(
            contentPadding: EdgeInsets.zero,
            leading: Icon(e.$2, color: brand),
            title: Text(
              e.$3,
              style: const TextStyle(fontWeight: FontWeight.bold),
            ),
            subtitle: Text(e.$4),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => go(e.$1),
          ),
        ),
    ],
  );
}

class Planner extends StatefulWidget {
  const Planner({super.key, required this.api});
  final NexusApi api;
  @override
  State<Planner> createState() => _PlannerState();
}

class _PlannerState extends State<Planner> {
  late Future<List<dynamic>> data;
  String? day;
  @override
  void initState() {
    super.initState();
    data = widget.api.schedule();
  }

  void reload() => setState(() => data = widget.api.schedule());
  @override
  Widget build(BuildContext context) => PageBody(
    title: 'Your study rhythm',
    subtitle: 'A little structure goes a long way.',
    children: [
      RemoteView(
        future: data,
        retry: reload,
        builder: (d) {
          final rows = d as List;
          final types = rows
              .map((e) => '${e['day_type'] ?? 'daily'}')
              .toSet()
              .toList();
          final selected = types.contains(day) ? day : types.firstOrNull;
          final filtered = rows.where(
            (e) => (e['day_type'] ?? 'daily') == selected,
          );
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Wrap(
                spacing: 8,
                children: types
                    .map(
                      (s) => ChoiceChip(
                        label: Text(s[0].toUpperCase() + s.substring(1)),
                        selected: s == selected,
                        onSelected: (_) => setState(() => day = s),
                      ),
                    )
                    .toList(),
              ),
              const SizedBox(height: 16),
              if (rows.isEmpty)
                const Panel(
                  child: Text(
                    'No schedule yet. Set up your study schedule in the web app.',
                  ),
                ),
              for (final r in filtered)
                Panel(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        formatTime('${r['time_slot'] ?? ''}'),
                        style: const TextStyle(
                          color: brand,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 12),
                      Text(
                        '${r['block_name'] ?? 'Study session'}',
                        style: const TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        '${r['activity'] ?? ''}',
                        style: const TextStyle(color: muted),
                      ),
                    ],
                  ),
                ),
              OutlinedButton.icon(
                onPressed: reload,
                icon: const Icon(Icons.refresh),
                label: const Text('Refresh schedule'),
              ),
            ],
          );
        },
      ),
    ],
  );
}

class SyllabusPage extends StatefulWidget {
  const SyllabusPage({super.key, required this.api});
  final NexusApi api;
  @override
  State<SyllabusPage> createState() => _SyllabusPageState();
}

class _SyllabusPageState extends State<SyllabusPage> {
  late Future<dynamic> data;
  String stream = 'DA';
  Map<String, dynamic> progress = {};
  final busy = <String>{};
  @override
  void initState() {
    super.initState();
    data = load();
  }

  Future<dynamic> load() async {
    final values = await Future.wait([
      rootBundle.loadString('assets/syllabus.json'),
      widget.api.progress(),
    ]);
    progress = Map<String, dynamic>.from(values[1] as Map);
    return jsonDecode(values[0] as String);
  }

  Future<void> toggle(String id) async {
    setState(() => busy.add(id));
    try {
      final value = await widget.api.toggle(id);
      if (mounted) setState(() => progress[id] = value);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text('$e')));
      }
    } finally {
      if (mounted) setState(() => busy.remove(id));
    }
  }

  @override
  Widget build(BuildContext context) => PageBody(
    title: 'One topic at a time',
    subtitle: 'Your existing CS and DA syllabus, synced to your account.',
    children: [
      SegmentedButton<String>(
        segments: const [
          ButtonSegment(value: 'DA', label: Text('GATE DA')),
          ButtonSegment(value: 'CS', label: Text('GATE CS')),
        ],
        selected: {stream},
        onSelectionChanged: (s) => setState(() => stream = s.first),
      ),
      const SizedBox(height: 20),
      RemoteView(
        future: data,
        retry: () => setState(() => data = load()),
        builder: (d) {
          final sections = d[stream] as List;
          final total = sections.fold<int>(
            0,
            (a, s) => a + (s['topics'] as List).length,
          );
          final done = sections.fold<int>(
            0,
            (a, s) =>
                a +
                (s['topics'] as List)
                    .where((t) => progress['${s['id']}-$t'] == true)
                    .length,
          );
          return Column(
            children: [
              Panel(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      '$done of $total topics completed',
                      style: const TextStyle(fontWeight: FontWeight.bold),
                    ),
                    const SizedBox(height: 12),
                    LinearProgressIndicator(
                      value: total == 0 ? 0 : done / total,
                      borderRadius: BorderRadius.circular(8),
                      minHeight: 8,
                    ),
                  ],
                ),
              ),
              for (final s in sections)
                Panel(
                  child: ExpansionTile(
                    tilePadding: EdgeInsets.zero,
                    childrenPadding: EdgeInsets.zero,
                    title: Text(
                      '${s['title']}',
                      style: const TextStyle(
                        fontSize: 17,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    subtitle: Text(
                      '${(s['topics'] as List).where((t) => progress['${s['id']}-$t'] == true).length} / ${(s['topics'] as List).length} topics',
                    ),
                    children: [
                      for (final t in s['topics'])
                        CheckboxListTile(
                          contentPadding: EdgeInsets.zero,
                          controlAffinity: ListTileControlAffinity.leading,
                          title: Text(
                            '$t',
                            style: const TextStyle(fontSize: 14),
                          ),
                          value: progress['${s['id']}-$t'] == true,
                          onChanged: busy.contains('${s['id']}-$t')
                              ? null
                              : (_) => toggle('${s['id']}-$t'),
                        ),
                    ],
                  ),
                ),
            ],
          );
        },
      ),
    ],
  );
}

class TestsPage extends StatefulWidget {
  const TestsPage({super.key, required this.api});
  final NexusApi api;
  @override
  State<TestsPage> createState() => _TestsPageState();
}

class _TestsPageState extends State<TestsPage> {
  late Future<dynamic> data;
  bool starting = false, recovering = true;
  Map<String, dynamic>? draft;
  String? recoveryError;
  @override
  void initState() {
    super.initState();
    data = widget.api.tests();
    recover();
  }

  Future<void> recover() async {
    setState(() {
      recovering = true;
      recoveryError = null;
    });
    try {
      final saved = await widget.api.attemptStore?.read();
      if (mounted) setState(() => draft = saved);
    } catch (e) {
      if (mounted) setState(() => recoveryError = '$e');
    } finally {
      if (mounted) setState(() => recovering = false);
    }
  }

  Future<void> clearSaved() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Discard saved practice?'),
        content: const Text(
          'Your answers on this device will be deleted. This does not submit or delete the attempt on the server.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c, false),
            child: const Text('Keep practice'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(c, true),
            child: const Text('Discard'),
          ),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    setState(() => recovering = true);
    try {
      await widget.api.attemptStore?.clear();
      await recover();
    } catch (e) {
      if (mounted) {
        setState(() {
          recoveryError = '$e';
          recovering = false;
        });
      }
    }
  }

  Future<void> resume() async {
    if (draft == null || starting) return;
    setState(() => starting = true);
    await Navigator.push(
      context,
      MaterialPageRoute(
        builder: (_) => TestPlayer(
          api: widget.api,
          attempt: Map<String, dynamic>.from(draft!['attempt']),
          draft: draft,
        ),
      ),
    );
    if (!mounted) return;
    setState(() {
      starting = false;
      data = widget.api.tests();
    });
    await recover();
  }

  Future<void> start(Map t) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: Text('${t['title']}'),
        content: Text(
          '${t['total_questions']} questions · ${t['duration_minutes'] ?? t['duration']} minutes\n\nThe timer starts when you begin. MCQ answers may carry negative marks; MSQ and NAT do not.',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(c, false),
            child: const Text('Not now'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(c, true),
            child: const Text('Begin test'),
          ),
        ],
      ),
    );
    if (ok != true || !mounted) return;
    setState(() => starting = true);
    try {
      final attempt = await widget.api.start(t['id']);
      if (!mounted) return;
      await Navigator.push(
        context,
        MaterialPageRoute(
          builder: (_) => TestPlayer(api: widget.api, attempt: attempt),
        ),
      );
      if (mounted) {
        setState(() => data = widget.api.tests());
        await recover();
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text('$e')));
      }
    } finally {
      if (mounted) setState(() => starting = false);
    }
  }

  @override
  Widget build(BuildContext context) => PageBody(
    title: 'Practice with purpose',
    subtitle: 'Build confidence, question by question.',
    children: [
      if (recovering) const LinearProgressIndicator(),
      if (recoveryError != null)
        Panel(
          child: Column(
            children: [
              Text('Could not restore saved practice. $recoveryError'),
              TextButton(
                onPressed: recovering ? null : recover,
                child: const Text('Retry recovery'),
              ),
              TextButton(
                onPressed: recovering ? null : clearSaved,
                child: const Text('Discard saved practice'),
              ),
            ],
          ),
        ),
      if (draft != null)
        Panel(
          color: const Color(0xffeeebff),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text(
                'Pick up where you left off',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 20),
              ),
              const SizedBox(height: 8),
              Text('${draft!['attempt']['test']['title']}'),
              const SizedBox(height: 8),
              const Text(
                'Your answers and review marks are saved. The timer keeps running while you are away; expired attempts open for submission.',
              ),
              const SizedBox(height: 16),
              FilledButton(
                onPressed: starting || recovering ? null : resume,
                child: const Text('Resume practice'),
              ),
              TextButton(
                onPressed: starting || recovering ? null : clearSaved,
                child: const Text('Discard saved practice'),
              ),
            ],
          ),
        ),
      RemoteView(
        future: data,
        retry: () => setState(() => data = widget.api.tests()),
        builder: (d) => Column(
          children: [
            if ((d as List).isEmpty)
              const Panel(
                child: Text(
                  'No tests available yet. Check back once your question bank is ready.',
                ),
              ),
            for (final t in d)
              Panel(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      '${t['stream'] ?? 'GATE'} · ${t['category'] ?? 'PRACTICE'}',
                      style: const TextStyle(
                        color: brand,
                        fontSize: 12,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      '${t['title']}',
                      style: const TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.bold,
                      ),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      '${t['total_questions']} questions · ${t['duration_minutes'] ?? t['duration']} min · ${t['total_marks']} marks',
                      style: const TextStyle(color: muted),
                    ),
                    if (t['user_best_score'] != null)
                      Text(
                        'Your best: ${t['user_best_score']}',
                        style: const TextStyle(color: brand),
                      ),
                    const SizedBox(height: 20),
                    FilledButton(
                      onPressed:
                          starting ||
                              recovering ||
                              draft != null ||
                              recoveryError != null
                          ? null
                          : () => start(t),
                      child: Text(starting ? 'Opening…' : 'Start practice'),
                    ),
                  ],
                ),
              ),
          ],
        ),
      ),
    ],
  );
}

class LibraryPage extends StatefulWidget {
  const LibraryPage({super.key, required this.api});
  final NexusApi api;
  @override
  State<LibraryPage> createState() => _LibraryPageState();
}

class _LibraryPageState extends State<LibraryPage> {
  late Future<dynamic> data;
  final paths = <String>[];
  String query = '';
  bool opening = false;
  @override
  void initState() {
    super.initState();
    data = load();
  }

  Future<dynamic> load() async => widget.api.demo
      ? [
          {'name': 'Study Documents', 'path': 'demo', 'type': 'FOLDER'},
        ]
      : await widget.api.request(
          paths.isEmpty
              ? '/library/roots'
              : '/library/list?path=${Uri.encodeQueryComponent(paths.last)}',
        );
  void refresh() => setState(() => data = load());
  Future<void> open(Map r) async {
    if (widget.api.demo) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text(
            'Connect your account to browse your server’s library.',
          ),
        ),
      );
      return;
    }
    if (r['isDirectory'] == true || r['type'] == 'FOLDER') {
      paths.add('${r['path']}');
      query = '';
      refresh();
      return;
    }
    if (opening) return;
    setState(() => opening = true);
    try {
      final name = '${r['name']}'.replaceAll(RegExp(r'[^a-zA-Z0-9._ -]'), '_');
      final extension = name.split('.').last.toLowerCase();
      if (!{
        'pdf',
        'txt',
        'csv',
        'png',
        'jpg',
        'jpeg',
        'webp',
        'doc',
        'docx',
        'xls',
        'xlsx',
        'ppt',
        'pptx',
      }.contains(extension)) {
        throw const ApiException(
          'This file type is not supported by the mobile viewer.',
        );
      }
      final bytes = await widget.api.download('${r['path']}');
      final temp = await getTemporaryDirectory();
      final folder = await Directory(
        '${temp.path}/nexus-documents',
      ).create(recursive: true);
      final file = File(
        '${folder.path}/${DateTime.now().microsecondsSinceEpoch}-$name',
      );
      await file.writeAsBytes(bytes, flush: true);
      final result = await OpenFilex.open(file.path);
      if (result.type != ResultType.done) throw ApiException(result.message);
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text('$e')));
      }
    } finally {
      if (mounted) setState(() => opening = false);
    }
  }

  @override
  Widget build(BuildContext context) => PageBody(
    title: 'Your learning shelf',
    subtitle: 'Browse study folders from your GATE Nexus server.',
    children: [
      if (opening) const LinearProgressIndicator(),
      TextField(
        decoration: const InputDecoration(
          hintText: 'Search this folder',
          prefixIcon: Icon(Icons.search),
        ),
        onChanged: (v) => setState(() => query = v.toLowerCase()),
      ),
      const SizedBox(height: 16),
      if (paths.isNotEmpty)
        TextButton.icon(
          onPressed: () {
            paths.removeLast();
            refresh();
          },
          icon: const Icon(Icons.arrow_back),
          label: const Text('Parent folder'),
        ),
      RemoteView(
        future: data,
        retry: refresh,
        builder: (d) {
          final rows = (d as List)
              .where((e) => '${e['name']}'.toLowerCase().contains(query))
              .toList();
          return Column(
            children: [
              if (rows.isEmpty)
                const Panel(child: Text('No resources found in this folder.')),
              for (final r in rows)
                Panel(
                  child: ListTile(
                    contentPadding: EdgeInsets.zero,
                    leading: Icon(
                      r['isDirectory'] == true || r['type'] == 'FOLDER'
                          ? Icons.folder_outlined
                          : Icons.description_outlined,
                      color: brand,
                    ),
                    title: Text('${r['name']}'),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => open(r),
                  ),
                ),
            ],
          );
        },
      ),
    ],
  );
}
