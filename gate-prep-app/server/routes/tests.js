const express = require('express');
const router = express.Router();
const db = require('../db');
const { authMiddleware } = require('../middleware/auth');

// Require authentication for all mock test routes
router.use(authMiddleware);

/**
 * Helper: Parse JSON or return value
 */
function safeJsonParse(val, fallback = null) {
  if (val == null) return fallback;
  if (typeof val === 'object') return val;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch (e) {
      return val;
    }
  }
  return val;
}

/**
 * Helper: Retrieve questions for a mock test
 */
async function getQuestionsForTest(test) {
  let questionIds = test.question_ids;
  if (typeof questionIds === 'string') {
    try {
      questionIds = JSON.parse(questionIds);
    } catch (e) {
      questionIds = null;
    }
  }

  if (Array.isArray(questionIds) && questionIds.length > 0) {
    const placeholders = questionIds.map(() => '?').join(',');
    const [rows] = await db.query(
      `SELECT * FROM test_questions WHERE id IN (${placeholders})`,
      questionIds
    );
    const map = new Map(rows.map((q) => [q.id, q]));
    const ordered = questionIds.map((id) => map.get(id)).filter(Boolean);
    if (ordered.length > 0) return ordered;
  }

  // Fallback to test_id foreign key
  const [fallbackRows] = await db.query(
    `SELECT * FROM test_questions WHERE test_id = ? ORDER BY id ASC`,
    [test.id]
  );
  return fallbackRows;
}

/**
 * 1. GET /api/tests
 * List curated & custom tests with difficulty, duration, and user's previous best score.
 */
async function listTests(req, res) {
  try {
    const userId = req.user.id;
    const { stream, category, subject, difficulty, is_custom } = req.query;

    let query = `
      SELECT 
        t.id, t.title, t.description, t.category, t.stream, t.course_id,
        t.subject, t.topic, t.difficulty, t.duration, t.duration_minutes,
        t.total_questions, t.total_marks, t.question_ids, t.is_custom, t.is_active,
        t.created_by, t.created_at,
        MAX(CASE WHEN att.status = 'completed' THEN att.score ELSE NULL END) AS user_best_score,
        COUNT(CASE WHEN att.status = 'completed' THEN att.id ELSE NULL END) AS attempt_count
      FROM mock_tests t
      LEFT JOIN test_attempts att ON t.id = att.test_id AND att.user_id = ?
      WHERE (t.is_active IS TRUE OR t.is_active IS NULL)
    `;
    const params = [userId];

    if (stream && stream !== 'ALL') {
      query += ` AND (t.stream = ? OR t.stream = 'ALL')`;
      params.push(stream);
    }
    if (category && category !== 'ALL') {
      query += ` AND t.category = ?`;
      params.push(category);
    }
    if (subject && subject !== 'ALL') {
      query += ` AND t.subject ILIKE ?`;
      params.push(`%${subject}%`);
    }
    if (difficulty && difficulty !== 'ALL') {
      query += ` AND t.difficulty = ?`;
      params.push(difficulty.toUpperCase());
    }
    if (is_custom !== undefined) {
      query += ` AND t.is_custom = ?`;
      params.push(is_custom === 'true' || is_custom === true);
    }

    query += `
      GROUP BY t.id
      ORDER BY t.is_custom ASC, t.id ASC
    `;

    const [rows] = await db.query(query, params);

    const formatted = rows.map((r) => {
      let qIds = safeJsonParse(r.question_ids, []);
      if (!Array.isArray(qIds)) qIds = [];

      const totalQ = r.total_questions > 0 ? r.total_questions : qIds.length;
      const durationMins = r.duration_minutes || r.duration || 60;

      return {
        id: r.id,
        title: r.title,
        description: r.description,
        category: r.category || 'FULL_MOCK',
        stream: r.stream || 'ALL',
        course_id: r.course_id,
        subject: r.subject,
        topic: r.topic,
        difficulty: r.difficulty || 'MEDIUM',
        duration: durationMins,
        duration_minutes: durationMins,
        total_questions: totalQ,
        total_marks: Number(r.total_marks || 0),
        is_custom: Boolean(r.is_custom),
        user_best_score: r.user_best_score != null ? Number(r.user_best_score) : null,
        attempt_count: parseInt(r.attempt_count || 0, 10),
        created_at: r.created_at
      };
    });

    res.json(formatted);
  } catch (err) {
    console.error('Error fetching mock tests list:', err);
    res.status(500).json({ error: 'Failed to fetch mock tests list' });
  }
}

/**
 * 2. POST /api/tests/custom
 * Generate an on-demand custom quiz given subject/topic filters and question count.
 */
async function createCustomQuiz(req, res) {
  try {
    const userId = req.user.id;
    const {
      subject,
      topic,
      difficulty,
      question_count,
      count,
      stream,
      course_id,
      title,
      duration
    } = req.body;

    const targetCount = Math.max(1, Math.min(65, parseInt(question_count || count || 5, 10)));

    let whereClauses = [];
    let params = [];

    if (stream && stream !== 'ALL') {
      whereClauses.push(`(stream = ? OR stream = 'ALL')`);
      params.push(stream);
    }
    if (course_id) {
      whereClauses.push(`course_id = ?`);
      params.push(course_id);
    }
    if (subject && subject !== 'ALL') {
      whereClauses.push(`subject ILIKE ?`);
      params.push(`%${subject}%`);
    }
    if (topic && topic !== 'ALL') {
      whereClauses.push(`topic ILIKE ?`);
      params.push(`%${topic}%`);
    }
    if (difficulty && difficulty !== 'ALL') {
      whereClauses.push(`difficulty = ?`);
      params.push(difficulty.toUpperCase());
    }

    let sql = 'SELECT * FROM test_questions';
    if (whereClauses.length > 0) {
      sql += ' WHERE ' + whereClauses.join(' AND ');
    }
    sql += ' ORDER BY RANDOM() LIMIT ?';
    params.push(targetCount);

    let [selectedQuestions] = await db.query(sql, params);

    // Fallback relaxation if strict filters didn't return enough questions
    if (selectedQuestions.length < targetCount) {
      const existingIds = new Set(selectedQuestions.map((q) => q.id));
      let fallbackSql = 'SELECT * FROM test_questions';
      let fallbackParams = [];
      if (subject && subject !== 'ALL') {
        fallbackSql += ' WHERE subject ILIKE ?';
        fallbackParams.push(`%${subject}%`);
      }
      fallbackSql += ' ORDER BY RANDOM() LIMIT ?';
      fallbackParams.push(targetCount * 2);

      const [fallbackRows] = await db.query(fallbackSql, fallbackParams);
      for (const q of fallbackRows) {
        if (!existingIds.has(q.id) && selectedQuestions.length < targetCount) {
          selectedQuestions.push(q);
          existingIds.add(q.id);
        }
      }
    }

    // Ultimate fallback: select any available questions if filter had no match
    if (selectedQuestions.length === 0) {
      const [anyRows] = await db.query(
        'SELECT * FROM test_questions ORDER BY RANDOM() LIMIT ?',
        [targetCount]
      );
      selectedQuestions = anyRows;
    }

    if (selectedQuestions.length === 0) {
      return res.status(404).json({ error: 'No questions available in question bank to generate quiz' });
    }

    const questionIds = selectedQuestions.map((q) => q.id);
    const totalMarks = selectedQuestions.reduce((sum, q) => sum + Number(q.marks || 1.0), 0);
    const calculatedDuration = duration ? parseInt(duration, 10) : Math.max(10, selectedQuestions.length * 3);
    const quizTitle = title || `Custom Quiz: ${subject || 'GATE Mixed'} (${selectedQuestions.length} Qs)`;
    const quizTopic = topic || (selectedQuestions[0]?.topic || null);
    const quizSubject = subject || (selectedQuestions[0]?.subject || null);
    const quizStream = stream || (selectedQuestions[0]?.stream || 'ALL');

    const [testResult, createdRows] = await db.query(
      `INSERT INTO mock_tests (
        title, description, category, stream, course_id,
        subject, topic, difficulty, duration, duration_minutes,
        total_questions, total_marks, question_ids, is_custom, is_active,
        created_by, created_at, updated_at
      ) VALUES (?, ?, 'CUSTOM_QUIZ', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, TRUE, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
      RETURNING *`,
      [
        quizTitle,
        `Custom generated quiz with ${selectedQuestions.length} questions.`,
        quizStream,
        course_id || null,
        quizSubject,
        quizTopic,
        difficulty || 'MEDIUM',
        calculatedDuration,
        calculatedDuration,
        selectedQuestions.length,
        totalMarks,
        JSON.stringify(questionIds),
        userId
      ]
    );

    const createdTest = (createdRows && createdRows[0]) ? createdRows[0] : {
      id: testResult.insertId,
      title: quizTitle,
      category: 'CUSTOM_QUIZ',
      duration: calculatedDuration,
      duration_minutes: calculatedDuration,
      total_questions: selectedQuestions.length,
      total_marks: totalMarks,
      is_custom: true
    };

    res.status(201).json({
      id: createdTest.id,
      title: createdTest.title,
      description: createdTest.description,
      category: 'CUSTOM_QUIZ',
      stream: createdTest.stream,
      course_id: createdTest.course_id,
      subject: createdTest.subject,
      topic: createdTest.topic,
      difficulty: createdTest.difficulty,
      duration: createdTest.duration || calculatedDuration,
      duration_minutes: createdTest.duration_minutes || calculatedDuration,
      total_questions: selectedQuestions.length,
      total_marks: Number(totalMarks),
      question_ids: questionIds,
      is_custom: true
    });
  } catch (err) {
    console.error('Error generating custom quiz:', err);
    res.status(500).json({ error: 'Failed to generate custom quiz' });
  }
}

/**
 * 3. GET /api/tests/analytics
 * Aggregate topic-wise accuracy and identify strong vs. weak areas across all attempts.
 */
async function getAnalytics(req, res) {
  try {
    const userId = req.user.id;

    // 1. Overall stats
    const [overallRows] = await db.query(
      `SELECT 
        COUNT(id) AS attempts_count,
        COUNT(DISTINCT test_id) AS tests_taken,
        COALESCE(AVG(score), 0) AS avg_score,
        COALESCE(AVG(accuracy), 0) AS avg_accuracy,
        COALESCE(SUM(attempted_count), 0) AS total_questions_attempted,
        COALESCE(SUM(correct_count), 0) AS total_correct,
        COALESCE(SUM(incorrect_count), 0) AS total_incorrect,
        COALESCE(SUM(total_questions), 0) AS total_questions_seen
      FROM test_attempts
      WHERE user_id = ? AND status = 'completed'`,
      [userId]
    );

    const overall = overallRows[0] || {
      attempts_count: 0,
      tests_taken: 0,
      avg_score: 0,
      avg_accuracy: 0,
      total_questions_attempted: 0,
      total_correct: 0,
      total_incorrect: 0,
      total_questions_seen: 0
    };

    const attemptsCount = parseInt(overall.attempts_count || 0, 10);
    const totalAttempted = parseInt(overall.total_questions_attempted || 0, 10);
    const totalCorrect = parseInt(overall.total_correct || 0, 10);
    const overallAccuracy = totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 10000) / 100 : 0.0;

    // 2. Topic-wise breakdown across all completed tests
    const [topicRows] = await db.query(
      `SELECT 
        tq.subject,
        tq.topic,
        COUNT(ta.id) AS total_seen,
        SUM(CASE WHEN ta.is_attempted THEN 1 ELSE 0 END) AS attempted,
        SUM(CASE WHEN ta.is_correct THEN 1 ELSE 0 END) AS correct,
        SUM(CASE WHEN ta.is_attempted AND NOT ta.is_correct THEN 1 ELSE 0 END) AS incorrect,
        SUM(COALESCE(ta.marks_awarded, 0)) AS marks_obtained
      FROM test_answers ta
      JOIN test_attempts att ON ta.attempt_id = att.id
      JOIN test_questions tq ON ta.question_id = tq.id
      WHERE att.user_id = ? AND att.status = 'completed'
      GROUP BY tq.subject, tq.topic
      ORDER BY tq.subject ASC, tq.topic ASC`,
      [userId]
    );

    const topicBreakdown = topicRows.map((r) => {
      const attCount = parseInt(r.attempted || 0, 10);
      const corrCount = parseInt(r.correct || 0, 10);
      const incorrCount = parseInt(r.incorrect || 0, 10);
      const accuracy = attCount > 0 ? Math.round((corrCount / attCount) * 10000) / 100 : 0.0;
      let status = 'MODERATE';
      if (accuracy >= 70) status = 'STRONG';
      else if (accuracy < 50) status = 'WEAK';

      return {
        subject: r.subject,
        topic: r.topic,
        total_questions: parseInt(r.total_seen || 0, 10),
        attempted: attCount,
        correct: corrCount,
        incorrect: incorrCount,
        marks_obtained: Math.round(Number(r.marks_obtained || 0) * 100) / 100,
        accuracy,
        status
      };
    });

    const strongTopics = topicBreakdown
      .filter((t) => t.status === 'STRONG' && t.attempted > 0)
      .sort((a, b) => b.accuracy - a.accuracy);

    const weakTopics = topicBreakdown
      .filter((t) => t.status === 'WEAK' && t.attempted > 0)
      .sort((a, b) => a.accuracy - b.accuracy);

    // 3. Chronological attempt trend (last 15 attempts)
    const [trendRows] = await db.query(
      `SELECT 
        att.id AS attempt_id,
        att.test_id,
        mt.title AS test_title,
        att.score,
        att.total_marks,
        att.accuracy,
        att.duration_seconds,
        att.created_at AS date
      FROM test_attempts att
      JOIN mock_tests mt ON att.test_id = mt.id
      WHERE att.user_id = ? AND att.status = 'completed'
      ORDER BY att.created_at ASC
      LIMIT 15`,
      [userId]
    );

    const trend = trendRows.map(r => ({
      attempt_id: r.attempt_id,
      test_id: r.test_id,
      test_title: r.test_title,
      score: Math.round(Number(r.score || 0) * 100) / 100,
      total_marks: Number(r.total_marks || 0),
      accuracy: Math.round(Number(r.accuracy || 0) * 100) / 100,
      duration_seconds: r.duration_seconds || 0,
      date: r.date
    }));

    // 4. Count unique questions missed by user
    const [missedRows] = await db.query(
      `SELECT COUNT(DISTINCT ta.question_id) AS missed_count
       FROM test_answers ta
       JOIN test_attempts att ON ta.attempt_id = att.id
       WHERE att.user_id = ? AND att.status = 'completed' AND (NOT ta.is_correct OR NOT ta.is_attempted)`,
      [userId]
    );
    const missedQuestionsCount = parseInt(missedRows[0]?.missed_count || 0, 10);

    // 5. Build topics dictionary for frontend consumption
    const topicsMap = {};
    for (const t of topicBreakdown) {
      topicsMap[t.topic] = {
        subject: t.subject,
        accuracy: t.accuracy,
        attempted: t.attempted,
        correct: t.correct,
        incorrect: t.incorrect,
        status: t.status
      };
    }

    res.json({
      overall: {
        attempts_count: attemptsCount,
        tests_taken: parseInt(overall.tests_taken || 0, 10),
        avg_score: Math.round(Number(overall.avg_score || 0) * 100) / 100,
        avg_accuracy: Math.round(Number(overall.avg_accuracy || 0) * 100) / 100,
        total_questions_attempted: totalAttempted,
        total_correct: totalCorrect,
        total_incorrect: parseInt(overall.total_incorrect || 0, 10),
        overall_accuracy: overallAccuracy
      },
      // Convenience properties for UI cards
      total_attempts: attemptsCount,
      avg_score: Math.round(Number(overall.avg_score || 0) * 100) / 100,
      avg_accuracy: Math.round(Number(overall.avg_accuracy || 0) * 100) / 100,
      total_solved: totalAttempted,
      missed_questions_count: missedQuestionsCount,
      topics: topicsMap,
      topic_breakdown: topicBreakdown,
      strong_topics: strongTopics,
      weak_topics: weakTopics,
      trend: trend
    });
  } catch (err) {
    console.error('Error fetching mock test analytics:', err);
    res.status(500).json({ error: 'Failed to fetch analytics' });
  }
}

/**
 * 4. POST /api/tests/attempts/:id/submit
 * Evaluate student responses against GATE scoring rules, record marks, and calculate accuracy.
 */
async function submitAttempt(req, res) {
  try {
    const userId = req.user.id;
    const attemptId = parseInt(req.params.id, 10);
    const { duration_seconds, time_taken_seconds, answers } = req.body;

    const [attemptRows] = await db.query(
      `SELECT * FROM test_attempts WHERE id = ?`,
      [attemptId]
    );

    if (attemptRows.length === 0) {
      return res.status(404).json({ error: 'Attempt not found' });
    }

    const attempt = attemptRows[0];
    if (attempt.user_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized to submit this attempt' });
    }

    // Fetch the test to get all questions
    const [testRows] = await db.query(`SELECT * FROM mock_tests WHERE id = ?`, [attempt.test_id]);
    if (testRows.length === 0) {
      return res.status(404).json({ error: 'Associated test not found' });
    }
    const test = testRows[0];
    const questions = await getQuestionsForTest(test);

    // Build map of student answers by question_id
    const studentAnswerMap = new Map();
    if (Array.isArray(answers)) {
      for (const ans of answers) {
        if (ans && ans.question_id != null) {
          studentAnswerMap.set(parseInt(ans.question_id, 10), ans);
        }
      }
    }

    let attemptedCount = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let unattemptedCount = 0;
    let positiveMarks = 0.0;
    let negativeMarks = 0.0;

    const processedAnswers = [];

    for (const q of questions) {
      const qId = q.id;
      const qType = (q.question_type || q.type || 'MCQ').toUpperCase();
      const qMarks = Number(q.marks || 1.0);
      const qNegMarks = Number(q.negative_marks || (qType === 'MCQ' ? 0.33 : 0.0));

      const rawAns = studentAnswerMap.get(qId);
      const selectedOption = rawAns
        ? (rawAns.selected_option !== undefined && rawAns.selected_option !== null
            ? rawAns.selected_option
            : rawAns.user_answer)
        : null;
      const status = rawAns ? (rawAns.status || 'ANSWERED') : 'NOT_ANSWERED';
      const timeSpent = rawAns ? parseInt(rawAns.time_spent_seconds || 0, 10) : 0;

      // Check if attempted
      let isAttempted = false;
      if (selectedOption !== null && selectedOption !== undefined && selectedOption !== '') {
        if (Array.isArray(selectedOption)) {
          if (selectedOption.length > 0) isAttempted = true;
        } else if (typeof selectedOption === 'string' && selectedOption.trim() !== '') {
          isAttempted = true;
        } else if (typeof selectedOption === 'number' && !isNaN(selectedOption)) {
          isAttempted = true;
        } else if (typeof selectedOption === 'object' && Object.keys(selectedOption).length > 0) {
          isAttempted = true;
        }
      }

      let isCorrect = false;
      let marksAwarded = 0.0;

      if (!isAttempted) {
        unattemptedCount++;
        isCorrect = false;
        marksAwarded = 0.0;
      } else {
        attemptedCount++;

        // ----------------------------------------------------
        // GATE SCORING EVALUATION
        // ----------------------------------------------------
        if (qType === 'MCQ') {
          // Single choice
          let studentChoice = typeof selectedOption === 'object' && selectedOption?.id
            ? selectedOption.id
            : String(selectedOption).trim();

          let correctChoice = q.correct_answer;
          if (typeof correctChoice === 'string') {
            try { correctChoice = JSON.parse(correctChoice); } catch (e) {}
          }
          if (typeof correctChoice === 'object' && correctChoice?.id) {
            correctChoice = correctChoice.id;
          }
          correctChoice = String(correctChoice).trim();

          if (studentChoice.toUpperCase() === correctChoice.toUpperCase()) {
            isCorrect = true;
            marksAwarded = qMarks;
            positiveMarks += qMarks;
            correctCount++;
          } else {
            isCorrect = false;
            marksAwarded = -qNegMarks;
            negativeMarks += qNegMarks;
            incorrectCount++;
          }
        } else if (qType === 'MSQ') {
          // Multiple Select Question: All correct options, NO partial, NO negative marking
          let studentChoices = [];
          if (Array.isArray(selectedOption)) {
            studentChoices = selectedOption.map((x) => (typeof x === 'object' && x ? x.id : x));
          } else if (typeof selectedOption === 'string') {
            try {
              const parsed = JSON.parse(selectedOption);
              if (Array.isArray(parsed)) {
                studentChoices = parsed.map((x) => (typeof x === 'object' && x ? x.id : x));
              } else {
                studentChoices = selectedOption.split(',').map((s) => s.trim());
              }
            } catch (e) {
              studentChoices = selectedOption.split(',').map((s) => s.trim());
            }
          }

          let correctChoices = q.correct_answer;
          if (typeof correctChoices === 'string') {
            try { correctChoices = JSON.parse(correctChoices); } catch (e) {}
          }
          if (!Array.isArray(correctChoices)) {
            correctChoices = [correctChoices];
          }
          correctChoices = correctChoices.map((x) => (typeof x === 'object' && x ? x.id : x));

          const normStudent = [...new Set(studentChoices.map((x) => String(x).trim().toUpperCase()))].sort();
          const normCorrect = [...new Set(correctChoices.map((x) => String(x).trim().toUpperCase()))].sort();

          const isExactMatch =
            normStudent.length === normCorrect.length &&
            normStudent.every((val, idx) => val === normCorrect[idx]);

          if (isExactMatch) {
            isCorrect = true;
            marksAwarded = qMarks;
            positiveMarks += qMarks;
            correctCount++;
          } else {
            isCorrect = false;
            marksAwarded = 0.0;
            // Strictly NO negative marking for MSQ
            incorrectCount++;
          }
        } else if (qType === 'NAT') {
          // Numerical Answer Type: Check tolerance range, NO negative marking
          let numVal = parseFloat(typeof selectedOption === 'object' && selectedOption ? selectedOption.value : selectedOption);

          let minTol = q.tolerance_min != null ? Number(q.tolerance_min) : (q.numerical_min != null ? Number(q.numerical_min) : null);
          let maxTol = q.tolerance_max != null ? Number(q.tolerance_max) : (q.numerical_max != null ? Number(q.numerical_max) : null);

          if (minTol == null || maxTol == null) {
            let exactAnswer = parseFloat(q.correct_answer);
            const tol = Number(q.numerical_tolerance || 0);
            if (minTol == null) minTol = exactAnswer - tol;
            if (maxTol == null) maxTol = exactAnswer + tol;
          }

          if (!isNaN(numVal) && numVal >= (minTol - 1e-5) && numVal <= (maxTol + 1e-5)) {
            isCorrect = true;
            marksAwarded = qMarks;
            positiveMarks += qMarks;
            correctCount++;
          } else {
            isCorrect = false;
            marksAwarded = 0.0;
            // Strictly NO negative marking for NAT
            incorrectCount++;
          }
        } else {
          // Generic fallback
          isCorrect = false;
          marksAwarded = 0.0;
          incorrectCount++;
        }
      }

      processedAnswers.push({
        attempt_id: attemptId,
        question_id: qId,
        selected_option: selectedOption != null ? JSON.stringify(selectedOption) : null,
        user_answer: selectedOption != null ? JSON.stringify(selectedOption) : null,
        is_attempted: isAttempted,
        is_correct: isCorrect,
        marks_awarded: Math.round(marksAwarded * 100) / 100,
        marks_obtained: Math.round(marksAwarded * 100) / 100,
        status: isAttempted ? (status || 'ANSWERED') : 'NOT_ANSWERED',
        time_spent_seconds: timeSpent
      });
    }

    // Save/update test_answers in database
    for (const ans of processedAnswers) {
      await db.query(
        `INSERT INTO test_answers (
          attempt_id, question_id, selected_option, user_answer,
          is_attempted, is_correct, marks_awarded, marks_obtained,
          status, time_spent_seconds, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
        ON CONFLICT (attempt_id, question_id) DO UPDATE SET
          selected_option = EXCLUDED.selected_option,
          user_answer = EXCLUDED.user_answer,
          is_attempted = EXCLUDED.is_attempted,
          is_correct = EXCLUDED.is_correct,
          marks_awarded = EXCLUDED.marks_awarded,
          marks_obtained = EXCLUDED.marks_obtained,
          status = EXCLUDED.status,
          time_spent_seconds = EXCLUDED.time_spent_seconds,
          updated_at = CURRENT_TIMESTAMP`,
        [
          ans.attempt_id,
          ans.question_id,
          ans.selected_option,
          ans.user_answer,
          ans.is_attempted,
          ans.is_correct,
          ans.marks_awarded,
          ans.marks_obtained,
          ans.status,
          ans.time_spent_seconds
        ]
      );
    }

    const netScore = Math.round((positiveMarks - negativeMarks) * 100) / 100;
    const accuracy = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 10000) / 100 : 0.0;
    const timeTaken = duration_seconds || time_taken_seconds || attempt.time_taken_seconds || 0;
    const totalMarks = Number(test.total_marks || attempt.total_marks || 0);

    // Update test_attempts
    await db.query(
      `UPDATE test_attempts SET
        status = 'completed',
        end_time = CURRENT_TIMESTAMP,
        duration_seconds = ?,
        time_taken_seconds = ?,
        score = ?,
        accuracy = ?,
        attempted_count = ?,
        correct_count = ?,
        incorrect_count = ?,
        unattempted_count = ?,
        positive_marks = ?,
        negative_marks = ?
      WHERE id = ?`,
      [
        timeTaken,
        timeTaken,
        netScore,
        accuracy,
        attemptedCount,
        correctCount,
        incorrectCount,
        unattemptedCount,
        Math.round(positiveMarks * 100) / 100,
        Math.round(negativeMarks * 100) / 100,
        attemptId
      ]
    );

    res.json({
      attempt_id: attemptId,
      test_id: attempt.test_id,
      status: 'completed',
      score: netScore,
      total_marks: totalMarks,
      max_score: totalMarks,
      accuracy: accuracy,
      attempted_count: attemptedCount,
      correct_count: correctCount,
      incorrect_count: incorrectCount,
      unattempted_count: unattemptedCount,
      positive_marks: Math.round(positiveMarks * 100) / 100,
      negative_marks: Math.round(negativeMarks * 100) / 100,
      negative_deducted: Math.round(negativeMarks * 100) / 100,
      duration_seconds: timeTaken,
      time_taken_seconds: timeTaken,
      attempt: {
        id: attemptId,
        test_id: attempt.test_id,
        test_title: test.title,
        status: 'completed',
        score: netScore,
        total_marks: totalMarks,
        accuracy: accuracy,
        accuracy_percent: accuracy,
        attempted_count: attemptedCount,
        correct_count: correctCount,
        incorrect_count: incorrectCount,
        unattempted_count: unattemptedCount,
        positive_marks: Math.round(positiveMarks * 100) / 100,
        negative_marks: Math.round(negativeMarks * 100) / 100,
        time_taken_seconds: timeTaken
      },
      test: {
        id: test.id,
        title: test.title,
        total_marks: totalMarks,
        total_questions: questions.length
      }
    });
  } catch (err) {
    console.error('Error submitting mock test attempt:', err);
    res.status(500).json({ error: 'Failed to submit test attempt' });
  }
}

/**
 * 5. GET /api/tests/attempts/:id/review
 * Fetch complete solutions, student choices, correct answers, and explanations.
 */
async function reviewAttempt(req, res) {
  try {
    const userId = req.user.id;
    const attemptId = parseInt(req.params.id, 10);

    const [attemptRows] = await db.query(
      `SELECT att.*, t.title AS test_title, t.category, t.stream, t.subject, t.duration, t.duration_minutes
       FROM test_attempts att
       JOIN mock_tests t ON att.test_id = t.id
       WHERE att.id = ?`,
      [attemptId]
    );

    if (attemptRows.length === 0) {
      return res.status(404).json({ error: 'Attempt not found' });
    }

    const attempt = attemptRows[0];
    if (attempt.user_id !== userId) {
      return res.status(403).json({ error: 'Unauthorized to view this attempt review' });
    }

    const [testRows] = await db.query(`SELECT * FROM mock_tests WHERE id = ?`, [attempt.test_id]);
    const test = testRows[0];
    const questions = await getQuestionsForTest(test);

    // Fetch student's recorded answers
    const [answerRows] = await db.query(
      `SELECT * FROM test_answers WHERE attempt_id = ?`,
      [attemptId]
    );
    const answerMap = new Map(answerRows.map((a) => [a.question_id, a]));

    const reviewQuestions = questions.map((q) => {
      const ans = answerMap.get(q.id);
      const selectedOption = ans ? safeJsonParse(ans.selected_option) : null;
      const parsedOptions = safeJsonParse(q.options, null);
      const parsedCorrect = safeJsonParse(q.correct_answer, q.correct_answer);

      return {
        id: q.id,
        question_id: q.id,
        question_text: q.question_text,
        question_type: q.question_type || q.type || 'MCQ',
        type: q.question_type || q.type || 'MCQ',
        options: parsedOptions,
        correct_answer: parsedCorrect,
        explanation: q.explanation,
        marks: Number(q.marks || 1.0),
        negative_marks: Number(q.negative_marks || 0.0),
        tolerance_min: q.tolerance_min != null ? Number(q.tolerance_min) : null,
        tolerance_max: q.tolerance_max != null ? Number(q.tolerance_max) : null,
        numerical_min: q.numerical_min != null ? Number(q.numerical_min) : null,
        numerical_max: q.numerical_max != null ? Number(q.numerical_max) : null,
        subject: q.subject,
        topic: q.topic,
        difficulty: q.difficulty || 'MEDIUM',
        selected_option: selectedOption,
        user_answer: selectedOption,
        is_attempted: ans ? Boolean(ans.is_attempted) : false,
        is_correct: ans ? Boolean(ans.is_correct) : false,
        marks_awarded: ans ? Number(ans.marks_awarded || 0) : 0,
        marks_obtained: ans ? Number(ans.marks_obtained || 0) : 0,
        status: ans ? (ans.status || 'NOT_ANSWERED') : 'NOT_ANSWERED',
        time_spent_seconds: ans ? parseInt(ans.time_spent_seconds || 0, 10) : 0
      };
    });

    // Compute topic breakdown for this single test
    const topicMap = new Map();
    for (const q of reviewQuestions) {
      const key = `${q.subject || 'General'}||${q.topic || 'General'}`;
      if (!topicMap.has(key)) {
        topicMap.set(key, {
          subject: q.subject || 'General',
          topic: q.topic || 'General',
          total_questions: 0,
          attempted: 0,
          correct: 0,
          incorrect: 0,
          marks_obtained: 0
        });
      }
      const t = topicMap.get(key);
      t.total_questions++;
      if (q.is_attempted) {
        t.attempted++;
        if (q.is_correct) t.correct++;
        else t.incorrect++;
      }
      t.marks_obtained += q.marks_awarded;
    }

    const topicBreakdown = Array.from(topicMap.values()).map((t) => ({
      ...t,
      total: t.total_questions,
      marks_obtained: Math.round(t.marks_obtained * 100) / 100,
      accuracy: t.attempted > 0 ? Math.round((t.correct / t.attempted) * 10000) / 100 : 0.0
    }));

    res.json({
      attempt: {
        id: attempt.id,
        test_id: attempt.test_id,
        test_title: attempt.test_title || (test && test.title),
        category: attempt.category,
        stream: attempt.stream,
        status: attempt.status,
        start_time: attempt.start_time,
        end_time: attempt.end_time,
        duration_seconds: attempt.duration_seconds || attempt.time_taken_seconds,
        time_taken_seconds: attempt.time_taken_seconds || attempt.duration_seconds,
        total_questions: attempt.total_questions || questions.length,
        total_marks: Number(attempt.total_marks || (test && test.total_marks) || 0),
        max_score: Number(attempt.max_score || (test && test.total_marks) || 0),
        score: Number(attempt.score),
        accuracy: Number(attempt.accuracy),
        accuracy_percent: Number(attempt.accuracy),
        attempted_count: attempt.attempted_count,
        correct_count: attempt.correct_count,
        incorrect_count: attempt.incorrect_count,
        unattempted_count: attempt.unattempted_count,
        positive_marks: Number(attempt.positive_marks),
        negative_marks: Number(attempt.negative_marks)
      },
      test: {
        id: test ? test.id : attempt.test_id,
        title: test ? test.title : attempt.test_title,
        total_marks: Number((test && test.total_marks) || attempt.total_marks || 0),
        total_questions: Number((test && test.total_questions) || attempt.total_questions || questions.length)
      },
      negative_deducted: Number(attempt.negative_marks || 0),
      answers: reviewQuestions,
      questions: reviewQuestions,
      topic_breakdown: topicBreakdown
    });
  } catch (err) {
    console.error('Error fetching mock test review:', err);
    res.status(500).json({ error: 'Failed to fetch attempt review' });
  }
}

/**
 * 6. POST /api/tests/:id/start
 * Start an attempt; returns questions while strictly omitting correct answers and explanations.
 */
async function startTest(req, res, next) {
  try {
    const testId = parseInt(req.params.id, 10);
    if (isNaN(testId)) {
      return next();
    }
    const userId = req.user.id;

    const [testRows] = await db.query(`SELECT * FROM mock_tests WHERE id = ?`, [testId]);
    if (testRows.length === 0) {
      return res.status(404).json({ error: 'Test not found' });
    }

    const test = testRows[0];
    const questions = await getQuestionsForTest(test);

    // Create a new in-progress test_attempt
    const durationMins = test.duration_minutes || test.duration || 60;
    const totalMarks = Number(test.total_marks || 0);

    const [attemptResult, createdAttempts] = await db.query(
      `INSERT INTO test_attempts (
        user_id, test_id, status, start_time, duration_seconds, time_taken_seconds,
        total_questions, total_marks, max_score, score, accuracy,
        attempted_count, correct_count, incorrect_count, unattempted_count,
        positive_marks, negative_marks, created_at
      ) VALUES (?, ?, 'in_progress', CURRENT_TIMESTAMP, 0, 0, ?, ?, ?, 0.0, 0.0, 0, 0, 0, ?, 0.0, 0.0, CURRENT_TIMESTAMP)
      RETURNING *`,
      [
        userId,
        test.id,
        questions.length,
        totalMarks,
        totalMarks,
        questions.length
      ]
    );

    const attemptId = (createdAttempts && createdAttempts[0]?.id) || attemptResult.insertId;

    // ========================================================
    // STRICT ANTI-LEAK PROJECTION
    // Strictly omit: correct_answer, explanation, tolerance_min,
    // tolerance_max, numerical_min, numerical_max, numerical_tolerance
    // ========================================================
    const sanitizedQuestions = questions.map((q) => {
      let parsedOptions = safeJsonParse(q.options, null);
      if (Array.isArray(parsedOptions)) {
        parsedOptions = parsedOptions.map((opt) => ({
          id: opt.id,
          text: opt.text
        }));
      }

      return {
        id: q.id,
        question_text: q.question_text,
        question_type: q.question_type || q.type || 'MCQ',
        type: q.question_type || q.type || 'MCQ',
        options: parsedOptions,
        marks: Number(q.marks || 1.0),
        negative_marks: Number(q.negative_marks || (q.question_type === 'MCQ' ? 0.33 : 0.0)),
        subject: q.subject,
        topic: q.topic,
        difficulty: q.difficulty || 'MEDIUM'
      };
    });

    res.status(201).json({
      attempt_id: attemptId,
      test: {
        id: test.id,
        title: test.title,
        description: test.description,
        category: test.category,
        stream: test.stream,
        duration: durationMins,
        duration_minutes: durationMins,
        total_questions: questions.length,
        total_marks: totalMarks
      },
      questions: sanitizedQuestions
    });
  } catch (err) {
    console.error('Error starting mock test attempt:', err);
    res.status(500).json({ error: 'Failed to start mock test attempt' });
  }
}

/**
 * GET /api/tests/:id
 * Fetch metadata for a single test.
 */
async function getTestDetails(req, res, next) {
  try {
    const testId = parseInt(req.params.id, 10);
    if (isNaN(testId)) {
      return next();
    }
    const userId = req.user.id;

    const [testRows] = await db.query(
      `SELECT t.*,
        MAX(CASE WHEN att.status = 'completed' THEN att.score ELSE NULL END) AS user_best_score,
        COUNT(CASE WHEN att.status = 'completed' THEN att.id ELSE NULL END) AS attempt_count
       FROM mock_tests t
       LEFT JOIN test_attempts att ON t.id = att.test_id AND att.user_id = ?
       WHERE t.id = ?
       GROUP BY t.id`,
      [userId, testId]
    );

    if (testRows.length === 0) {
      return res.status(404).json({ error: 'Test not found' });
    }

    const t = testRows[0];
    const durationMins = t.duration_minutes || t.duration || 60;

    res.json({
      id: t.id,
      title: t.title,
      description: t.description,
      category: t.category,
      stream: t.stream,
      course_id: t.course_id,
      subject: t.subject,
      topic: t.topic,
      difficulty: t.difficulty,
      duration: durationMins,
      duration_minutes: durationMins,
      total_questions: t.total_questions,
      total_marks: Number(t.total_marks),
      is_custom: Boolean(t.is_custom),
      user_best_score: t.user_best_score != null ? Number(t.user_best_score) : null,
      attempt_count: parseInt(t.attempt_count || 0, 10),
      created_at: t.created_at
    });
  } catch (err) {
    console.error('Error fetching test details:', err);
    res.status(500).json({ error: 'Failed to fetch test details' });
  }
}

/**
 * 7. POST /api/tests/drill/weak-areas
 * Automatically generate a targeted practice quiz containing questions from
 * the student's weak topics and previously missed questions.
 */
async function createWeakAreaDrill(req, res) {
  try {
    const userId = req.user.id;
    const { stream = 'ALL', count = 10 } = req.body;
    const targetCount = Math.max(3, Math.min(30, parseInt(count, 10) || 10));

    // 1. Find all question IDs the student previously missed or got incorrect
    const [missedRows] = await db.query(
      `SELECT DISTINCT ta.question_id
       FROM test_answers ta
       JOIN test_attempts att ON ta.attempt_id = att.id
       WHERE att.user_id = ? AND att.status = 'completed' AND (NOT ta.is_correct OR NOT ta.is_attempted)
       LIMIT 30`,
      [userId]
    );
    const missedQIds = missedRows.map(r => r.question_id);

    // 2. Identify weak topics (<50% accuracy)
    const [weakTopicRows] = await db.query(
      `SELECT tq.topic
       FROM test_answers ta
       JOIN test_attempts att ON ta.attempt_id = att.id
       JOIN test_questions tq ON ta.question_id = tq.id
       WHERE att.user_id = ? AND att.status = 'completed'
       GROUP BY tq.topic
       HAVING (SUM(CASE WHEN ta.is_correct THEN 1 ELSE 0 END)::numeric / NULLIF(SUM(CASE WHEN ta.is_attempted THEN 1 ELSE 0 END), 0)) < 0.50`,
      [userId]
    );
    const weakTopicNames = weakTopicRows.map(r => r.topic);

    let selectedQuestions = [];
    const chosenIds = new Set();

    // Priority A: Pick from missed questions
    if (missedQIds.length > 0) {
      const placeholders = missedQIds.map(() => '?').join(',');
      const [missedQuestions] = await db.query(
        `SELECT * FROM test_questions WHERE id IN (${placeholders}) ORDER BY RANDOM() LIMIT ?`,
        [...missedQIds, Math.min(targetCount, missedQIds.length)]
      );
      for (const q of missedQuestions) {
        selectedQuestions.push(q);
        chosenIds.add(q.id);
      }
    }

    // Priority B: If we still need more questions, sample from weak topics
    if (selectedQuestions.length < targetCount && weakTopicNames.length > 0) {
      const placeholders = weakTopicNames.map(() => '?').join(',');
      const needed = targetCount - selectedQuestions.length;
      let weakTopicSql = `SELECT * FROM test_questions WHERE topic IN (${placeholders})`;
      let weakTopicParams = [...weakTopicNames];

      if (chosenIds.size > 0) {
        const notInPlaceholders = Array.from(chosenIds).map(() => '?').join(',');
        weakTopicSql += ` AND id NOT IN (${notInPlaceholders})`;
        weakTopicParams.push(...Array.from(chosenIds));
      }
      weakTopicSql += ` ORDER BY RANDOM() LIMIT ?`;
      weakTopicParams.push(needed);

      const [weakQuestions] = await db.query(weakTopicSql, weakTopicParams);
      for (const q of weakQuestions) {
        selectedQuestions.push(q);
        chosenIds.add(q.id);
      }
    }

    // Priority C: Fallback to general random questions if no weak topics/missed questions yet
    if (selectedQuestions.length < targetCount) {
      const needed = targetCount - selectedQuestions.length;
      let fallbackSql = `SELECT * FROM test_questions`;
      let fallbackParams = [];

      if (chosenIds.size > 0) {
        const notInPlaceholders = Array.from(chosenIds).map(() => '?').join(',');
        fallbackSql += ` WHERE id NOT IN (${notInPlaceholders})`;
        fallbackParams.push(...Array.from(chosenIds));
      }
      fallbackSql += ` ORDER BY RANDOM() LIMIT ?`;
      fallbackParams.push(needed);

      const [fallbackQuestions] = await db.query(fallbackSql, fallbackParams);
      for (const q of fallbackQuestions) {
        selectedQuestions.push(q);
        chosenIds.add(q.id);
      }
    }

    if (selectedQuestions.length === 0) {
      return res.status(404).json({ error: 'No questions available to generate weak-area drill test.' });
    }

    // Calculate duration & marks (approx 2 mins per question)
    const durationMins = Math.max(10, selectedQuestions.length * 2);
    const totalMarks = selectedQuestions.reduce((acc, q) => acc + Number(q.marks || 1), 0);
    const finalQuestionIds = selectedQuestions.map(q => q.id);

    const drillTitle = weakTopicNames.length > 0
      ? `🎯 Weak-Area Drill: ${weakTopicNames.slice(0, 2).join(', ')}${weakTopicNames.length > 2 ? ' +' + (weakTopicNames.length - 2) + ' more' : ''}`
      : `🎯 Targeted Precision Drill (${selectedQuestions.length} Qs)`;

    // Insert into mock_tests
    const [, testRows] = await db.query(
      `INSERT INTO mock_tests (
        title, description, stream, category, difficulty, duration, duration_minutes,
        total_questions, total_marks, question_ids, is_custom, is_active, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE, TRUE, ?)
      RETURNING *`,
      [
        drillTitle,
        `Adaptive practice test specifically targeted at previously missed questions and weak syllabus areas.`,
        stream,
        'WEAK_AREA_DRILL',
        'HARD',
        durationMins,
        durationMins,
        selectedQuestions.length,
        totalMarks,
        JSON.stringify(finalQuestionIds),
        userId
      ]
    );

    const createdTest = testRows[0];

    res.status(201).json({
      test: {
        id: createdTest.id,
        title: createdTest.title,
        description: createdTest.description,
        category: createdTest.category,
        difficulty: createdTest.difficulty,
        duration: durationMins,
        duration_minutes: durationMins,
        total_questions: selectedQuestions.length,
        total_marks: totalMarks,
        is_custom: true,
        weak_topics_targeted: weakTopicNames,
        missed_questions_included: missedQIds.filter(id => chosenIds.has(id)).length
      }
    });
  } catch (err) {
    console.error('Error generating weak-area drill:', err);
    res.status(500).json({ error: 'Failed to generate weak-area drill' });
  }
}

// Wire routes supporting both root-mount ('/api/tests') and prefix-mount ('/api')
router.get(['/', '/tests'], listTests);
router.post(['/custom', '/tests/custom'], createCustomQuiz);
router.post(['/drill/weak-areas', '/tests/drill/weak-areas'], createWeakAreaDrill);
router.get(['/analytics', '/tests/analytics'], getAnalytics);
router.post(['/attempts/:id/submit', '/tests/attempts/:id/submit'], submitAttempt);
router.get(['/attempts/:id/review', '/tests/attempts/:id/review'], reviewAttempt);
router.post(['/:id/start', '/tests/:id/start'], startTest);
router.get(['/:id', '/tests/:id'], getTestDetails);

module.exports = router;

