import 'dart:async';
import 'package:flutter/material.dart';
import '../data/nexus_api.dart';
import 'nexus_app.dart';

class TestPlayer extends StatefulWidget {
  const TestPlayer({
    super.key,
    required this.api,
    required this.attempt,
    this.draft,
  });
  final NexusApi api;
  final Map<String, dynamic> attempt;
  final Map<String, dynamic>? draft;
  @override
  State<TestPlayer> createState() => _TestPlayerState();
}

class _TestPlayerState extends State<TestPlayer> {
  late final List questions;
  late final DateTime started, deadline;
  late final Timer timer;
  final scroll = ScrollController();
  final answers = <int, dynamic>{}, marked = <int>{};
  int index = 0, remaining = 0, clearVersion = 0;
  bool busy = false, expired = false, complete = false;
  String? error, saveError;
  Map<String, dynamic>? result;
  Future<dynamic>? review;
  @override
  void initState() {
    super.initState();
    questions = widget.attempt['questions'] as List;
    final draft = widget.draft;
    started = draft == null ? DateTime.now() : DateTime.parse(draft['started']);
    deadline = draft == null
        ? started.add(
            Duration(
              minutes: int.parse(
                '${widget.attempt['test']['duration_minutes']}',
              ),
            ),
          )
        : DateTime.parse(draft['deadline']);
    if (draft != null) {
      answers.addAll(
        (draft['answers'] as Map).map((k, v) => MapEntry(int.parse('$k'), v)),
      );
      marked.addAll((draft['marked'] as List).cast<int>());
      index = (draft['index'] as int).clamp(
        0,
        questions.isEmpty ? 0 : questions.length - 1,
      );
    }
    persist();
    timer = Timer.periodic(const Duration(seconds: 1), (_) => tick());
    WidgetsBinding.instance.addPostFrameCallback((_) => tick());
  }

  Future<void> persist() async {
    if (complete) return;
    try {
      await widget.api.attemptStore?.save({
        'version': 1,
        'attempt': widget.attempt,
        'started': started.toIso8601String(),
        'deadline': deadline.toIso8601String(),
        'answers': answers.map((k, v) => MapEntry('$k', v)),
        'marked': marked.toList(),
        'index': index,
      });
      if (mounted && saveError != null) setState(() => saveError = null);
    } catch (_) {
      if (mounted) {
        setState(
          () => saveError =
              'Could not save on this device. Keep this test open and retry saving.',
        );
      }
    }
  }

  void change(VoidCallback action) {
    setState(action);
    persist();
  }

  void tick() {
    if (!mounted || complete) return;
    final left = deadline.difference(DateTime.now()).inSeconds;
    setState(() => remaining = left.clamp(0, 86400));
    if (left <= 0 && !expired) {
      expired = true;
      submit(false);
    }
  }

  @override
  void dispose() {
    timer.cancel();
    scroll.dispose();
    super.dispose();
  }

  Future<void> submit(bool confirm) async {
    if (busy || complete) return;
    if (confirm) {
      final ok = await showDialog<bool>(
        context: context,
        builder: (c) => AlertDialog(
          title: const Text('Submit your answers?'),
          content: Text(
            '${answers.length} of ${questions.length} answered. You can review solutions after submitting.',
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(c, false),
              child: const Text('Keep working'),
            ),
            FilledButton(
              onPressed: () => Navigator.pop(c, true),
              child: const Text('Submit test'),
            ),
          ],
        ),
      );
      if (ok != true || !mounted || busy || complete) return;
    }
    setState(() {
      busy = true;
      error = null;
    });
    try {
      if (widget.draft != null && !widget.api.demo) {
        final existing = await widget.api.request(
          '/tests/attempts/${widget.attempt['attempt_id']}/review',
        );
        if (existing['attempt']['status'] == 'completed') {
          result = Map<String, dynamic>.from(existing['attempt']);
          review = Future.value(existing);
          complete = true;
          timer.cancel();
          try {
            await widget.api.attemptStore?.clear();
          } catch (_) {
            saveError =
                'Result saved, but local cleanup failed. Clear saved practice from Tests.';
          }
          if (mounted) {
            setState(() {
              result = Map<String, dynamic>.from(existing['attempt']);
              review = Future.value(existing);
            });
          }
          return;
        }
      }
      final r = await widget.api.submit(
        widget.attempt['attempt_id'],
        answers,
        DateTime.now().difference(started).inSeconds,
      );
      result = r;
      if (!widget.api.demo) {
        review = widget.api.request(
          '/tests/attempts/${widget.attempt['attempt_id']}/review',
        );
      }
      complete = true;
      timer.cancel();
      try {
        await widget.api.attemptStore?.clear();
      } catch (_) {
        saveError =
            'Result saved, but local cleanup failed. Retry clearing saved practice from Tests.';
      }
      if (mounted) {
        setState(() {
          result = r;
          complete = true;
          timer.cancel();
        });
      }
    } catch (e) {
      if (mounted) setState(() => error = '$e');
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  void selectQuestion(int value) {
    change(() => index = value);
    if (scroll.hasClients) scroll.jumpTo(0);
  }

  @override
  Widget build(BuildContext context) {
    if (complete) {
      return Scaffold(
        appBar: AppBar(title: const Text('Your scorecard')),
        body: PageBody(
          title: 'Every attempt counts.',
          subtitle: widget.api.demo
              ? 'Demo result · not saved to your account'
              : 'Your result has been saved.',
          children: [
            Panel(
              color: const Color(0xffeeebff),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(
                    '${result!['score']} / ${result!['total_marks']}',
                    style: const TextStyle(
                      fontSize: 44,
                      fontWeight: FontWeight.bold,
                      color: brand,
                    ),
                  ),
                  Text(
                    '${result!['accuracy']}% accuracy',
                    style: const TextStyle(fontSize: 18),
                  ),
                  const SizedBox(height: 12),
                  const Text('Use your mistakes to choose what to study next.'),
                ],
              ),
            ),
            if (widget.api.demo)
              const Panel(
                child: Text(
                  'Solutions\n\n1. B: The identity matrix has determinant 1.\n\n2. A and B: 2 and 3 are prime.\n\n3. 0.25: Independent tosses give ½ × ½ = ¼.',
                ),
              )
            else
              RemoteView(
                future: review!,
                retry: () => setState(
                  () => review = widget.api.request(
                    '/tests/attempts/${widget.attempt['attempt_id']}/review',
                  ),
                ),
                builder: (r) => Column(
                  children: [
                    for (final q in r['questions'] ?? [])
                      Panel(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '${q['question_text']}',
                              style: const TextStyle(
                                fontWeight: FontWeight.bold,
                              ),
                            ),
                            const SizedBox(height: 12),
                            Text(
                              'Your answer: ${q['user_answer'] ?? q['selected_option'] ?? 'Unanswered'}',
                            ),
                            Text('Correct answer: ${q['correct_answer']}'),
                            const SizedBox(height: 12),
                            Text('${q['explanation'] ?? ''}'),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
            if (saveError != null) Text(saveError!),
            FilledButton(
              onPressed: () => Navigator.pop(context),
              child: const Text('Back to practice'),
            ),
          ],
        ),
      );
    }
    if (questions.isEmpty) {
      return Scaffold(
        appBar: AppBar(),
        body: const Center(child: Text('This test has no questions.')),
      );
    }
    final q = questions[index] as Map;
    final id = int.parse('${q['id']}');
    final type = q['question_type'] ?? q['type'];
    final options = q['options'] is List ? q['options'] as List : [];
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, result) {
        if (!didPop) {
          showDialog<void>(
            context: context,
            builder: (c) => AlertDialog(
              title: const Text('Your test is running'),
              content: const Text(
                'Submit your answers to finish and leave the test.',
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(c),
                  child: const Text('Continue'),
                ),
              ],
            ),
          );
        }
      },
      child: Scaffold(
        appBar: AppBar(
          automaticallyImplyLeading: false,
          title: Text(
            '${remaining ~/ 60}:${(remaining % 60).toString().padLeft(2, '0')}',
            style: TextStyle(
              color: remaining < 60 ? Colors.red : brand,
              fontWeight: FontWeight.bold,
            ),
          ),
          actions: [
            TextButton(
              onPressed: busy ? null : () => submit(true),
              child: const Text('Submit'),
            ),
          ],
        ),
        body: SafeArea(
          child: ListView(
            controller: scroll,
            padding: const EdgeInsets.all(24),
            children: [
              Text(
                '${widget.attempt['test']['title']}',
                style: const TextStyle(color: muted),
              ),
              const SizedBox(height: 20),
              Wrap(
                spacing: 8,
                runSpacing: 8,
                children: List.generate(questions.length, (i) {
                  final qid = int.parse('${questions[i]['id']}');
                  return Semantics(
                    label:
                        'Question ${i + 1}${marked.contains(qid) ? ', marked for review' : ''}${answers.containsKey(qid) ? ', answered' : ''}',
                    child: ChoiceChip(
                      label: Text(
                        '${i + 1}${marked.contains(qid) ? ' ★' : ''}',
                      ),
                      selected: i == index,
                      backgroundColor: answers.containsKey(qid)
                          ? const Color(0xffd9f3e8)
                          : Colors.white,
                      onSelected: expired ? null : (_) => selectQuestion(i),
                    ),
                  );
                }),
              ),
              const SizedBox(height: 24),
              Text(
                'QUESTION ${index + 1} OF ${questions.length} · $type',
                style: const TextStyle(
                  color: brand,
                  fontWeight: FontWeight.bold,
                  fontSize: 12,
                ),
              ),
              const SizedBox(height: 16),
              Text(
                '${q['question_text']}',
                style: const TextStyle(
                  fontSize: 22,
                  fontWeight: FontWeight.w600,
                  height: 1.5,
                ),
              ),
              const SizedBox(height: 24),
              if (type == 'NAT')
                TextFormField(
                  key: ValueKey('nat-$id-$clearVersion'),
                  initialValue: '${answers[id] ?? ''}',
                  enabled: !busy && !expired,
                  keyboardType: const TextInputType.numberWithOptions(
                    decimal: true,
                    signed: true,
                  ),
                  decoration: const InputDecoration(
                    labelText: 'Numerical answer',
                  ),
                  onChanged: (v) {
                    final n = double.tryParse(v);
                    change(() {
                      if (n == null || !n.isFinite) {
                        answers.remove(id);
                      } else {
                        answers[id] = v;
                      }
                    });
                  },
                )
              else
                for (final o in options)
                  Panel(
                    child: CheckboxListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text('${o['id']}. ${o['text']}'),
                      value: type == 'MSQ'
                          ? (answers[id] as List? ?? []).contains(o['id'])
                          : answers[id] == o['id'],
                      onChanged: busy || expired
                          ? null
                          : (v) => change(() {
                              if (type == 'MSQ') {
                                final values = List<dynamic>.from(
                                  answers[id] as List? ?? [],
                                );
                                v == true
                                    ? values.add(o['id'])
                                    : values.remove(o['id']);
                                if (values.isEmpty) {
                                  answers.remove(id);
                                } else {
                                  answers[id] = values;
                                }
                              } else {
                                if (v == true) {
                                  answers[id] = o['id'];
                                } else {
                                  answers.remove(id);
                                }
                              }
                            }),
                    ),
                  ),
              Wrap(
                spacing: 12,
                children: [
                  TextButton(
                    onPressed: busy || expired
                        ? null
                        : () => change(() {
                            answers.remove(id);
                            clearVersion++;
                          }),
                    child: const Text('Clear response'),
                  ),
                  TextButton.icon(
                    onPressed: expired
                        ? null
                        : () => change(
                            () => marked.contains(id)
                                ? marked.remove(id)
                                : marked.add(id),
                          ),
                    icon: Icon(
                      marked.contains(id) ? Icons.star : Icons.star_border,
                    ),
                    label: const Text('Mark for review'),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              if (saveError != null)
                Panel(
                  child: Column(
                    children: [
                      Text(
                        saveError!,
                        style: const TextStyle(color: Colors.red),
                      ),
                      TextButton(
                        onPressed: persist,
                        child: const Text('Retry saving'),
                      ),
                    ],
                  ),
                ),
              if (error != null)
                Panel(
                  child: Column(
                    children: [
                      Text(error!, style: const TextStyle(color: Colors.red)),
                      TextButton(
                        onPressed: busy ? null : () => submit(false),
                        child: const Text('Retry submission'),
                      ),
                    ],
                  ),
                ),
              if (expired)
                const Text(
                  'Time is up. Your answers are locked. Retry submission if the connection failed.',
                ),
              FilledButton(
                onPressed: busy
                    ? null
                    : expired
                    ? () => submit(false)
                    : index < questions.length - 1
                    ? () => selectQuestion(index + 1)
                    : () => submit(true),
                child: Text(
                  busy
                      ? 'Submitting…'
                      : expired
                      ? 'Submit answers'
                      : index < questions.length - 1
                      ? 'Save & next'
                      : 'Finish test',
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
