const sampleQuestions = [
  // ==========================================
  // GATE DA: LINEAR ALGEBRA
  // ==========================================
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Linear Algebra',
    topic: 'Eigenvalues and Eigenvectors',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'Consider the matrix A = [[2, 1], [1, 2]]. Which of the following is the set of eigenvalues of A?',
    options: [
      { id: 'A', text: '{1, 3}' },
      { id: 'B', text: '{2, 2}' },
      { id: 'C', text: '{1, 2}' },
      { id: 'D', text: '{0, 4}' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'The characteristic equation is det(A - lambda*I) = (2 - lambda)^2 - 1 = lambda^2 - 4*lambda + 3 = 0, giving eigenvalues lambda = 1 and lambda = 3.',
    difficulty: 'EASY'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Linear Algebra',
    topic: 'Singular Value Decomposition (SVD)',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'Let A be a 3 x 3 real matrix whose singular values are sigma_1 = 4, sigma_2 = 2, and sigma_3 = 1. The absolute value of the determinant of A, |det(A)|, is ____.',
    options: null,
    correct_answer: 8,
    tolerance_min: 8.0,
    tolerance_max: 8.0,
    numerical_min: 8.0,
    numerical_max: 8.0,
    numerical_tolerance: 0.0,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'For any square matrix A, |det(A)| is equal to the product of all its singular values: 4 * 2 * 1 = 8.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Linear Algebra',
    topic: 'Vector Spaces and Subspaces',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'Let V = R^3. Which of the following subsets of V is/are valid subspace(s) of R^3?',
    options: [
      { id: 'A', text: 'W1 = {(x, y, z) in R^3 : x + 2y - 3z = 0}' },
      { id: 'B', text: 'W2 = {(x, y, z) in R^3 : x + y + z = 1}' },
      { id: 'C', text: 'W3 = {(x, y, z) in R^3 : x * y = 0}' },
      { id: 'D', text: 'W4 = {(x, y, z) in R^3 : x = 2y and y = 3z}' }
    ],
    correct_answer: ['A', 'D'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: 'W1 and W4 represent linear homogeneous equations passing through the origin, which satisfy closure under vector addition and scalar multiplication. W2 does not contain the origin (0+0+0 != 1). W3 is not closed under addition (e.g. (1,0,0) + (0,1,0) = (1,1,0) which has x*y = 1 != 0).',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Linear Algebra',
    topic: 'Rank and Nullity',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'A linear transformation T: R^5 -> R^3 has nullity equal to 2. By the Rank-Nullity Theorem, the rank of T is ____.',
    options: null,
    correct_answer: 3,
    tolerance_min: 3.0,
    tolerance_max: 3.0,
    numerical_min: 3.0,
    numerical_max: 3.0,
    numerical_tolerance: 0.0,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: 'Rank(T) + Nullity(T) = dim(Domain). Rank(T) + 2 = 5 implies Rank(T) = 3.',
    difficulty: 'EASY'
  },

  // ==========================================
  // GATE DA: PROBABILITY & STATISTICS
  // ==========================================
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Probability and Statistics',
    topic: 'Bayes Theorem',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'A medical condition has a prevalence of 1% in a population. A test has 95% sensitivity (true positive rate) and 90% specificity (true negative rate). If a person tests positive, what is the probability (rounded to 3 decimals) that they have the disease?',
    options: [
      { id: 'A', text: '0.088' },
      { id: 'B', text: '0.095' },
      { id: 'C', text: '0.150' },
      { id: 'D', text: '0.950' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'P(D) = 0.01, P(~D) = 0.99. P(+|D) = 0.95, P(+|~D) = 0.10. By Bayes theorem: P(D|+) = (0.95*0.01) / (0.95*0.01 + 0.10*0.99) = 0.0095 / (0.0095 + 0.099) = 0.0095 / 0.1085 ≈ 0.08756 ≈ 0.088.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Probability and Statistics',
    topic: 'Poisson Distribution',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'Packets arrive at a router according to a Poisson process with rate lambda = 2 packets/second. What is the probability that exactly 0 packets arrive in a 1-second interval? (Round to 3 decimal places; e^-2 ≈ 0.1353)',
    options: null,
    correct_answer: 0.135,
    tolerance_min: 0.134,
    tolerance_max: 0.136,
    numerical_min: 0.134,
    numerical_max: 0.136,
    numerical_tolerance: 0.001,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'P(X = 0) = (e^-2 * 2^0) / 0! = e^-2 ≈ 0.1353, rounding to 0.135.',
    difficulty: 'EASY'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Probability and Statistics',
    topic: 'Expectation and Variance',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'Let X and Y be two independent random variables with E[X] = 2, Var(X) = 3, E[Y] = 4, and Var(Y) = 5. Which of the following statements is/are TRUE?',
    options: [
      { id: 'A', text: 'E[2X - 3Y] = -8' },
      { id: 'B', text: 'Var(2X - 3Y) = 57' },
      { id: 'C', text: 'Cov(X, Y) = 0' },
      { id: 'D', text: 'E[XY] = 8' }
    ],
    correct_answer: ['A', 'B', 'C', 'D'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: 'E[2X - 3Y] = 2(2) - 3(4) = -8. Since X and Y are independent: Var(2X - 3Y) = 4*3 + 9*5 = 12 + 45 = 57. Cov(X,Y) = 0 and E[XY] = E[X]*E[Y] = 8. All options are correct.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Probability and Statistics',
    topic: 'Central Limit Theorem',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'According to the Central Limit Theorem, the distribution of the sample mean X_bar of n i.i.d. random variables with mean mu and variance sigma^2 converges in distribution to:',
    options: [
      { id: 'A', text: 'N(mu, sigma^2 / n)' },
      { id: 'B', text: 'N(n*mu, sigma^2)' },
      { id: 'C', text: 'Student t-distribution with n-1 degrees of freedom' },
      { id: 'D', text: 'Uniform(mu - sigma, mu + sigma)' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'The sample mean of n i.i.d. variables converges asymptotically to a normal distribution with mean mu and variance sigma^2/n.',
    difficulty: 'EASY'
  },

  // ==========================================
  // GATE DA: MACHINE LEARNING
  // ==========================================
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Machine Learning',
    topic: 'Logistic Regression',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'In standard binary Logistic Regression using sigmoid sigma(z) = 1 / (1 + e^-z), if the linear score z = w^T*x + b equals 0, what is the output probability P(Y=1|x)?',
    options: [
      { id: 'A', text: '0.0' },
      { id: 'B', text: '0.5' },
      { id: 'C', text: '1.0' },
      { id: 'D', text: '0.25' }
    ],
    correct_answer: 'B',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'sigma(0) = 1 / (1 + e^0) = 1 / (1 + 1) = 0.5.',
    difficulty: 'EASY'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Machine Learning',
    topic: 'Decision Trees',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'A node in a decision tree contains 4 samples of class C1 and 6 samples of class C2. The Gini Impurity of this node is ____. (Give answer as a decimal with 2 decimal places)',
    options: null,
    correct_answer: 0.48,
    tolerance_min: 0.47,
    tolerance_max: 0.49,
    numerical_min: 0.47,
    numerical_max: 0.49,
    numerical_tolerance: 0.01,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'p1 = 4/10 = 0.4, p2 = 6/10 = 0.6. Gini Impurity = 1 - (0.4^2 + 0.6^2) = 1 - (0.16 + 0.36) = 1 - 0.52 = 0.48.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Machine Learning',
    topic: 'Regularization',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'Which of the following statements about L1 (Lasso) and L2 (Ridge) regularization is/are TRUE?',
    options: [
      { id: 'A', text: 'L1 regularization encourages sparsity by driving weight coefficients to exactly zero.' },
      { id: 'B', text: 'L2 regularization penalizes the L2-norm squared of the weight vector.' },
      { id: 'C', text: 'Increasing the regularization hyperparameter lambda increases model variance.' },
      { id: 'D', text: 'Both L1 and L2 regularization help prevent overfitting.' }
    ],
    correct_answer: ['A', 'B', 'D'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: 'A, B, and D are true. C is false because increasing lambda increases model bias and reduces variance.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Machine Learning',
    topic: 'Model Evaluation Metrics',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'A classifier produces: True Positives = 40, False Positives = 10, False Negatives = 10, True Negatives = 40. The F1-score of the classifier is ____. (Round to 2 decimal places)',
    options: null,
    correct_answer: 0.80,
    tolerance_min: 0.79,
    tolerance_max: 0.81,
    numerical_min: 0.79,
    numerical_max: 0.81,
    numerical_tolerance: 0.01,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: 'Precision = TP / (TP + FP) = 40 / 50 = 0.80. Recall = TP / (TP + FN) = 40 / 50 = 0.80. F1 = 2 * (0.80 * 0.80) / (0.80 + 0.80) = 0.80.',
    difficulty: 'EASY'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Machine Learning',
    topic: 'Principal Component Analysis (PCA)',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'Principal Component Analysis (PCA) identifies directions of maximum variance by computing the eigenvectors of which matrix for centered data?',
    options: [
      { id: 'A', text: 'Sample covariance matrix' },
      { id: 'B', text: 'Hessian matrix of the loss' },
      { id: 'C', text: 'Adjacency matrix' },
      { id: 'D', text: 'Confusion matrix' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'PCA computes the eigendecomposition of the sample covariance matrix (1/n) * X^T * X for zero-centered data.',
    difficulty: 'EASY'
  },

  // ==========================================
  // GATE DA: ARTIFICIAL INTELLIGENCE & PYTHON
  // ==========================================
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Artificial Intelligence',
    topic: 'Informed Search',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'In A* search with evaluation function f(n) = g(n) + h(n), the graph-search version is guaranteed to find an optimal path if the heuristic h(n) satisfies which condition?',
    options: [
      { id: 'A', text: 'Consistency (monotonicity)' },
      { id: 'B', text: 'Strict overestimation' },
      { id: 'C', text: 'Non-admissibility' },
      { id: 'D', text: 'Exponential bounds' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'Consistency (monotonicity) guarantees that the estimated cost f(n) never decreases along any path, ensuring optimal solution without reopening closed nodes.',
    difficulty: 'EASY'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Artificial Intelligence',
    topic: 'Game Playing and Minimax',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'In Minimax with Alpha-Beta pruning, consider a MIN node. If alpha = 5 and its second child evaluates to 3, what is the maximum value this MIN node can return?',
    options: null,
    correct_answer: 3,
    tolerance_min: 3.0,
    tolerance_max: 3.0,
    numerical_min: 3.0,
    numerical_max: 3.0,
    numerical_tolerance: 0.0,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'Since the MIN node minimizes over its children, once it encounters a value of 3, its final value cannot exceed 3. Because 3 <= alpha (5), beta <= alpha triggers an alpha-cutoff.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Programming, Data Structures and Algorithms',
    topic: 'Python Lists and Slicing',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'Consider the Python code: `nums = [1, 2, 3, 4, 5, 6]; res = [x**2 for x in nums if x % 2 == 0][::-1]`. What does `res` evaluate to?',
    options: [
      { id: 'A', text: '[36, 16, 4]' },
      { id: 'B', text: '[4, 16, 36]' },
      { id: 'C', text: '[16, 4]' },
      { id: 'D', text: '[25, 9, 1]' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'Even numbers in nums are [2, 4, 6]. Their squares are [4, 16, 36]. Applying the slice [::-1] reverses the list to [36, 16, 4].',
    difficulty: 'EASY'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Programming, Data Structures and Algorithms',
    topic: 'Python Built-in Types',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'Which of the following statements about Python 3 data structures is/are TRUE?',
    options: [
      { id: 'A', text: 'Tuples and strings are immutable.' },
      { id: 'B', text: 'Lists and sets are mutable.' },
      { id: 'C', text: 'The `is` operator checks for object identity whereas `==` checks for equality.' },
      { id: 'D', text: 'Keys in a Python dictionary must be hashable.' }
    ],
    correct_answer: ['A', 'B', 'C', 'D'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: 'All 4 statements are foundational facts in Python: immutability of tuples/strings, mutability of lists/sets, `is` vs `==`, and hashability requirements for dict keys.',
    difficulty: 'EASY'
  },

  // ==========================================
  // GATE CS: DATA STRUCTURES & ALGORITHMS
  // ==========================================
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Algorithms',
    topic: 'Asymptotic Analysis',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'Consider the recurrence relation T(n) = 2T(n/2) + Theta(n). By the Master Theorem, what is the asymptotic solution of T(n)?',
    options: [
      { id: 'A', text: 'Theta(n log n)' },
      { id: 'B', text: 'Theta(n)' },
      { id: 'C', text: 'Theta(n^2)' },
      { id: 'D', text: 'Theta(log n)' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'Here a = 2, b = 2, and f(n) = Theta(n^1). Since log_b(a) = log_2(2) = 1 and f(n) = Theta(n^(log_b(a))), this corresponds to Case 2 of the Master Theorem, yielding Theta(n log n).',
    difficulty: 'EASY'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Programming and Data Structures',
    topic: 'Binary Search Trees',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'How many structurally distinct Binary Search Trees (BSTs) can be constructed with 4 distinct keys?',
    options: null,
    correct_answer: 14,
    tolerance_min: 14.0,
    tolerance_max: 14.0,
    numerical_min: 14.0,
    numerical_max: 14.0,
    numerical_tolerance: 0.0,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'The number of distinct BSTs with n keys is given by the n-th Catalan number: C_4 = (1/5) * (8 choose 4) = (1/5) * 70 = 14.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Algorithms',
    topic: 'Minimum Spanning Trees',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'Which of the following statements about Minimum Spanning Trees (MST) in an undirected, connected weighted graph is/are TRUE?',
    options: [
      { id: 'A', text: 'If all edge weights in the graph are distinct, then the MST is unique.' },
      { id: 'B', text: 'The shortest path between any two vertices in the graph is always an edge in the MST.' },
      { id: 'C', text: "Kruskal's algorithm runs in O(|E| log |V|) using Disjoint Set Union." },
      { id: 'D', text: "Prim's algorithm with a Fibonacci heap runs in O(|E| + |V| log |V|)." }
    ],
    correct_answer: ['A', 'C', 'D'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: "A, C, and D are standard graph theory results. B is false because the MST minimizes total weight of all edges, not individual pairwise shortest paths.",
    difficulty: 'MEDIUM'
  },

  // ==========================================
  // GATE CS: THEORY OF COMPUTATION
  // ==========================================
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Theory of Computation',
    topic: 'Finite Automata',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: "What is the minimum number of states in a Minimal DFA that accepts the language L = {w in {0, 1}* : w ends with '01'}?",
    options: [
      { id: 'A', text: '2' },
      { id: 'B', text: '3' },
      { id: 'C', text: '4' },
      { id: 'D', text: '5' }
    ],
    correct_answer: 'B',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: "State 0: Start / suffix not ending in 0. State 1: Suffix ends with 0. State 2 (Accepting): Suffix ends with 01. Exactly 3 states are required.",
    difficulty: 'EASY'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Theory of Computation',
    topic: 'Decidability',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'Which of the following problems is/are UNDECIDABLE?',
    options: [
      { id: 'A', text: 'Halting problem for Turing machines' },
      { id: 'B', text: 'Emptiness problem for Context-Free Grammars' },
      { id: 'C', text: 'Equivalence problem for Context-Free Grammars' },
      { id: 'D', text: 'Membership problem for Regular Languages' }
    ],
    correct_answer: ['A', 'C'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: 'The Halting problem and CFG equivalence problem are undecidable. CFG emptiness and Regular membership are decidable.',
    difficulty: 'MEDIUM'
  },

  // ==========================================
  // GATE CS: OPERATING SYSTEMS & ARCHITECTURE
  // ==========================================
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Operating Systems',
    topic: 'CPU Scheduling',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'Three processes P1, P2, P3 arrive at time t=0 with burst times 8 ms, 4 ms, and 2 ms. Using non-preemptive Shortest Job First (SJF) scheduling, the average waiting time (in ms) is ____. (Round to 2 decimal places)',
    options: null,
    correct_answer: 2.67,
    tolerance_min: 2.60,
    tolerance_max: 2.70,
    numerical_min: 2.60,
    numerical_max: 2.70,
    numerical_tolerance: 0.05,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'Execution order: P3 (2ms) -> P2 (4ms) -> P1 (8ms). Waiting times: P3 = 0 ms, P2 = 2 ms, P1 = 2 + 4 = 6 ms. Average waiting time = (0 + 2 + 6)/3 = 8/3 ≈ 2.667 ms.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Operating Systems',
    topic: 'Virtual Memory',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'In a virtual memory system with 4 KB page size, how many bits are required for the page offset field?',
    options: [
      { id: 'A', text: '10 bits' },
      { id: 'B', text: '12 bits' },
      { id: 'C', text: '14 bits' },
      { id: 'D', text: '16 bits' }
    ],
    correct_answer: 'B',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: '4 KB = 4 * 1024 bytes = 4096 bytes = 2^12 bytes, requiring 12 offset bits.',
    difficulty: 'EASY'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Computer Organization and Architecture',
    topic: 'Pipelining',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'A non-pipelined processor executes an instruction in 10 ns. A 5-stage pipeline has equal stage delays of 2 ns each. Assuming no pipeline hazards or stalls, the ideal speedup for a large number of instructions approaches ____.',
    options: null,
    correct_answer: 5,
    tolerance_min: 5.0,
    tolerance_max: 5.0,
    numerical_min: 5.0,
    numerical_max: 5.0,
    numerical_tolerance: 0.0,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: 'Speedup = Non-pipelined time / Pipelined cycle time. With balanced stages and no stalls, speedup = 10 ns / 2 ns = 5.',
    difficulty: 'EASY'
  },

  // ==========================================
  // GATE CS: DATABASES & NETWORKS
  // ==========================================
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Databases',
    topic: 'Relational Database Normalization',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'A relation R(A, B, C, D) has functional dependencies A -> B, B -> C, and C -> D. The primary candidate key is A. What is the highest normal form satisfied by R?',
    options: [
      { id: 'A', text: '1NF' },
      { id: 'B', text: '2NF' },
      { id: 'C', text: '3NF' },
      { id: 'D', text: 'BCNF' }
    ],
    correct_answer: 'B',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'Candidate key is A. Transitive dependencies (A -> B -> C -> D) violate 3NF. Since A is a single attribute key, no partial key dependencies exist, so R is in 2NF.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Computer Networks',
    topic: 'Transport and Application Layer Protocols',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'Which of the following protocols typically operate over UDP at the Transport layer?',
    options: [
      { id: 'A', text: 'DNS (standard domain queries)' },
      { id: 'B', text: 'DHCP' },
      { id: 'C', text: 'FTP control connection' },
      { id: 'D', text: 'SNMP' }
    ],
    correct_answer: ['A', 'B', 'D'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: 'DNS (port 53), DHCP (ports 67/68), and SNMP (port 161) use UDP. FTP control uses TCP port 21.',
    difficulty: 'EASY'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Computer Networks',
    topic: 'IPv4 and CIDR Subnetting',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'An organization is assigned IP prefix 192.168.10.0/24. The block is divided into 4 equal-sized subnets. The maximum number of usable host IP addresses per subnet is ____.',
    options: null,
    correct_answer: 62,
    tolerance_min: 62.0,
    tolerance_max: 62.0,
    numerical_min: 62.0,
    numerical_max: 62.0,
    numerical_tolerance: 0.0,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'Dividing into 4 subnets requires 2 subnet bits, making the prefix /26. Host bits = 32 - 26 = 6. Total addresses per subnet = 2^6 = 64. Usable host addresses = 64 - 2 = 62.',
    difficulty: 'MEDIUM'
  },

  // ==========================================
  // CORE FOUNDATIONS (CALCULUS, OPTIMIZATION, DS & ALGO)
  // ==========================================
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Calculus and Optimization',
    topic: 'Gradient Descent and Convexity',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'Let f: R^n -> R be a twice continuously differentiable strictly convex function. Which of the following conditions is necessary and sufficient for x* to be the unique global minimizer of f?',
    options: [
      { id: 'A', text: 'Grad f(x*) = 0' },
      { id: 'B', text: 'Grad f(x*) > 0' },
      { id: 'C', text: 'det(Hessian f(x*)) = 0' },
      { id: 'D', text: 'f(x*) = 0' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'For an unconstrained strictly convex differentiable function, the stationary point condition Grad f(x*) = 0 is both necessary and sufficient for the unique global minimizer.',
    difficulty: 'EASY'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Programming and Data Structures',
    topic: 'Hashing and Collision Resolution',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'Which of the following statements about open addressing collision resolution techniques in hash tables is/are TRUE?',
    options: [
      { id: 'A', text: 'Linear probing suffers from primary clustering.' },
      { id: 'B', text: 'Quadratic probing eliminates primary clustering but may suffer from secondary clustering.' },
      { id: 'C', text: 'Double hashing uses a second hash function to calculate the probe step size.' },
      { id: 'D', text: 'Open addressing allows the load factor alpha to exceed 1.0 without resizing.' }
    ],
    correct_answer: ['A', 'B', 'C'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: 'A, B, and C are correct properties of open addressing. D is false because open addressing stores all elements inside the fixed table array, so alpha cannot exceed 1.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Algorithms',
    topic: 'Shortest Path Algorithms',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: "What is the time complexity of Dijkstra's single-source shortest path algorithm implemented with a binary min-heap on a graph with V vertices and E edges?",
    options: [
      { id: 'A', text: 'O((V + E) log V)' },
      { id: 'B', text: 'O(V^2)' },
      { id: 'C', text: 'O(V * E)' },
      { id: 'D', text: 'O(E log E + V)' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: "With a binary min-heap, extract-min takes O(V log V) and decrease-key takes O(E log V), giving total time O((V + E) log V).",
    difficulty: 'EASY'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Probability and Statistics',
    topic: 'Geometric Distribution',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'A fair coin (P(Head) = 0.5) is tossed repeatedly until the first Head appears. The expected number of coin tosses is ____.',
    options: null,
    correct_answer: 2,
    tolerance_min: 2.0,
    tolerance_max: 2.0,
    numerical_min: 2.0,
    numerical_max: 2.0,
    numerical_tolerance: 0.0,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'The number of trials until the first success in independent Bernoulli trials follows a Geometric distribution with parameter p = 0.5. The expectation is E[X] = 1 / p = 1 / 0.5 = 2.',
    difficulty: 'EASY'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Linear Algebra',
    topic: 'Matrix Trace and Properties',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'A 3 x 3 real matrix A has eigenvalues 2, -1, and 4. The trace of matrix A, Tr(A), is ____.',
    options: null,
    correct_answer: 5,
    tolerance_min: 5.0,
    tolerance_max: 5.0,
    numerical_min: 5.0,
    numerical_max: 5.0,
    numerical_tolerance: 0.0,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: 'The trace of any square matrix equals the sum of its eigenvalues: Tr(A) = 2 + (-1) + 4 = 5.',
    difficulty: 'EASY'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Programming and Data Structures',
    topic: 'Stack Applications',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'Which of the following applications inherently rely on a Last-In First-Out (LIFO) stack data structure?',
    options: [
      { id: 'A', text: 'Function call stack and recursion handling' },
      { id: 'B', text: 'Evaluation and conversion of infix expressions to postfix' },
      { id: 'C', text: 'Breadth-First Search (BFS) graph traversal' },
      { id: 'D', text: 'Syntax parsing and balanced parenthesis verification' }
    ],
    correct_answer: ['A', 'B', 'D'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: 'Function call tracking, expression conversion, and bracket matching use Stacks (LIFO). BFS uses a Queue (FIFO).',
    difficulty: 'EASY'
  },
  // ==========================================
  // GATE DA: PROBABILITY & DISTRIBUTIONS
  // ==========================================
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Probability and Statistics',
    topic: 'Bayes Theorem',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'A disease screening test has a sensitivity of 95% (true positive rate) and a specificity of 90% (true negative rate). If the disease prevalence in the population is 2%, what is the posterior probability that a person who tests positive actually has the disease?',
    options: [
      { id: 'A', text: 'Approximately 16.2%' },
      { id: 'B', text: 'Approximately 95.0%' },
      { id: 'C', text: 'Approximately 50.0%' },
      { id: 'D', text: 'Approximately 8.5%' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'By Bayes Theorem: P(D|+) = [P(+|D)*P(D)] / [P(+|D)*P(D) + P(+|no D)*P(no D)] = [0.95 * 0.02] / [0.95 * 0.02 + 0.10 * 0.98] = 0.019 / (0.019 + 0.098) = 0.019 / 0.117 ≈ 0.1624 (16.2%).',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Probability and Statistics',
    topic: 'Poisson Distribution',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'Network requests arrive at a server following a Poisson process at an average rate of 2 requests per millisecond. The probability that at least one request arrives in a given 1 millisecond window, rounded to two decimal places, is ____.',
    options: null,
    correct_answer: 0.86,
    tolerance_min: 0.85,
    tolerance_max: 0.87,
    numerical_min: 0.85,
    numerical_max: 0.87,
    numerical_tolerance: 0.02,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'For a Poisson random variable X with parameter lambda = 2: P(X >= 1) = 1 - P(X = 0) = 1 - e^(-2) ≈ 1 - 0.1353 = 0.8647 ≈ 0.86.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Probability and Statistics',
    topic: 'Normal Distribution',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'Let X be a normally distributed continuous random variable with mean mu and standard deviation sigma. Which of the following statements is/are TRUE?',
    options: [
      { id: 'A', text: 'The skewness of X is strictly 0, and its excess kurtosis is 0.' },
      { id: 'B', text: 'Approximately 68.27% of the total probability lies within the interval [mu - sigma, mu + sigma].' },
      { id: 'C', text: 'The median and the mode of X are both equal to the mean mu.' },
      { id: 'D', text: 'The moment generating function M_X(t) does not exist for t != 0.' }
    ],
    correct_answer: ['A', 'B', 'C'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'Normal distributions are symmetric (zero skewness, mesokurtic with excess kurtosis = 0). Mean = Median = Mode = mu. The empirical 68-95-99.7 rule holds. MGF exists for all real t: exp(mu*t + 0.5*sigma^2*t^2).',
    difficulty: 'MEDIUM'
  },
  // ==========================================
  // GATE DA: MACHINE LEARNING & AI
  // ==========================================
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Machine Learning',
    topic: 'Regularization',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'In linear regression, consider L1 (Lasso) and L2 (Ridge) regularizers. Which of the following statements is/are correct?',
    options: [
      { id: 'A', text: 'Lasso regularization (L1 norm) tends to produce sparse weight vectors by driving some coefficients exactly to zero.' },
      { id: 'B', text: 'Ridge regularization (L2 norm) has a closed-form analytical solution given by (X^T X + lambda I)^(-1) X^T y.' },
      { id: 'C', text: 'Both Ridge and Lasso regularization strictly increase the training error while reducing generalization variance.' },
      { id: 'D', text: 'Ridge regularization performs feature selection by setting insignificant weights to zero.' }
    ],
    correct_answer: ['A', 'B', 'C'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'Lasso (L1) yields sparsity (feature selection) due to diamond constraint contours. Ridge (L2) shrinks weights continuously toward zero but does not set them to exact zero. Ridge has the explicit closed form (X^T X + lambda*I)^(-1) X^T y.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Machine Learning',
    topic: 'Clustering',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'Which of the following optimization objectives is minimized by the standard Lloyd\'s K-Means clustering algorithm?',
    options: [
      { id: 'A', text: 'Sum of squared Euclidean distances of data points to their nearest cluster centroids (inertia)' },
      { id: 'B', text: 'Maximum margin between opposing hyperplanes of different clusters' },
      { id: 'C', text: 'Cross-entropy log-likelihood over a mixture of Dirichlet priors' },
      { id: 'D', text: 'Sum of Manhattan distances between all pairs of cluster centroids' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'K-Means minimizes within-cluster sum of squares (WCSS / inertia): J = sum_k sum_{x in C_k} ||x - mu_k||^2.',
    difficulty: 'EASY'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Machine Learning',
    topic: 'Dimensionality Reduction',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'In Principal Component Analysis (PCA) performed on a dataset with covariance matrix eigenvalues lambda_1 = 12, lambda_2 = 6, and lambda_3 = 2, the percentage of total variance explained by the first two principal components is ____%.',
    options: null,
    correct_answer: 90,
    tolerance_min: 90.0,
    tolerance_max: 90.0,
    numerical_min: 90.0,
    numerical_max: 90.0,
    numerical_tolerance: 0.0,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'Total variance = 12 + 6 + 2 = 20. Variance explained by first two components = (12 + 6) / 20 = 18 / 20 = 0.90 = 90%.',
    difficulty: 'EASY'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Artificial Intelligence',
    topic: 'Search Algorithms',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'In graph search, which condition guarantees that the A* search algorithm is optimal (i.e., will always find the lowest cost path)?',
    options: [
      { id: 'A', text: 'The heuristic function h(n) must be consistent (monotonic)' },
      { id: 'B', text: 'The heuristic function h(n) must overestimate the actual distance to the goal' },
      { id: 'C', text: 'The step costs between adjacent nodes must be strictly decreasing' },
      { id: 'D', text: 'The branching factor of every non-terminal state must equal 2' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'For graph search with closed list (explored set), consistency (h(n) <= c(n, a, n\') + h(n\')) guarantees that whenever a node is expanded, the path found to it is already optimal.',
    difficulty: 'MEDIUM'
  },
  // ==========================================
  // GATE DA: DATABASES & SQL
  // ==========================================
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Database Management',
    topic: 'Relational Algebra',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'Let relation R have 100 tuples and relation S have 50 tuples. What is the maximum and minimum possible number of tuples in the natural join of R and S (R ⋈ S) when they share a common attribute A?',
    options: [
      { id: 'A', text: 'Max: 5000, Min: 0' },
      { id: 'B', text: 'Max: 100, Min: 50' },
      { id: 'C', text: 'Max: 150, Min: 50' },
      { id: 'D', text: 'Max: 5000, Min: 50' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'If all tuples in R and S have the identical value for attribute A, the natural join degenerates into a Cartesian product with 100 * 50 = 5000 tuples. If the sets of values for A are completely disjoint, the join produces 0 tuples.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'DA',
    course_id: 2,
    subject: 'Database Management',
    topic: 'Normalization',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'Consider a relational schema R(A, B, C, D) with functional dependencies F = {A -> B, B -> C, C -> D, D -> A}. Which of the following statements is/are correct?',
    options: [
      { id: 'A', text: 'Every attribute in R is a prime attribute.' },
      { id: 'B', text: 'The candidate keys of R are {A}, {B}, {C}, and {D}.' },
      { id: 'C', text: 'Relation R is in Boyce-Codd Normal Form (BCNF).' },
      { id: 'D', text: 'Relation R is in 3NF but violates BCNF.' }
    ],
    correct_answer: ['A', 'B', 'C'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'From the cyclic FDs, closures of A, B, C, D all determine ABCD. Thus, candidate keys are {A}, {B}, {C}, and {D}. All attributes are prime. Since every determinant in F is a superkey, R satisfies BCNF (and therefore 3NF).',
    difficulty: 'HARD'
  },
  // ==========================================
  // GATE CS: ALGORITHMS & THEORY OF COMPUTATION
  // ==========================================
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Algorithms',
    topic: 'Recurrence Relations',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'Consider the divide-and-conquer recurrence relation T(n) = 8*T(n/2) + Theta(n^2). The exponent k in the asymptotic time complexity Theta(n^k) is ____.',
    options: null,
    correct_answer: 3,
    tolerance_min: 3.0,
    tolerance_max: 3.0,
    numerical_min: 3.0,
    numerical_max: 3.0,
    numerical_tolerance: 0.0,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'By Master Theorem: a = 8, b = 2, log_b(a) = log_2(8) = 3. Since f(n) = Theta(n^2) and n^(log_b(a)) = n^3, case 1 applies: T(n) = Theta(n^3). The exponent k = 3.',
    difficulty: 'EASY'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Algorithms',
    topic: 'Graph Algorithms',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'Dijkstra\'s algorithm implemented using a binary min-heap finds the single-source shortest paths on a directed graph G = (V, E) with non-negative edge weights in time complexity:',
    options: [
      { id: 'A', text: 'O((|V| + |E|) log |V|)' },
      { id: 'B', text: 'O(|V|^3)' },
      { id: 'C', text: 'O(|V| |E|)' },
      { id: 'D', text: 'O(|V| log |E|)' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'With a binary min-heap, extracting min takes O(|V| log |V|) and decrease-key operations take O(|E| log |V|), giving O((|V| + |E|) log |V|).',
    difficulty: 'EASY'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Theory of Computation',
    topic: 'Regular Languages',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'Which of the following operations are closed for the class of Regular Languages?',
    options: [
      { id: 'A', text: 'Set complementation' },
      { id: 'B', text: 'Kleene star closure' },
      { id: 'C', text: 'Homomorphism and inverse homomorphism' },
      { id: 'D', text: 'Intersection and set difference' }
    ],
    correct_answer: ['A', 'B', 'C', 'D'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'Regular languages are closed under union, intersection, complementation, difference, concatenation, Kleene star, reversal, homomorphism, and inverse homomorphism.',
    difficulty: 'MEDIUM'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Theory of Computation',
    topic: 'Decidability',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'Which of the following language decision problems is DECIDABLE by an algorithm that always halts?',
    options: [
      { id: 'A', text: 'Determining if a given Deterministic Finite Automaton (DFA) accepts an empty language (L(DFA) = empty)' },
      { id: 'B', text: 'Determining if two Context-Free Grammars (CFGs) generate the identical language (L(G1) = L(G2))' },
      { id: 'C', text: 'Determining if a given Turing Machine halts on a blank tape' },
      { id: 'D', text: 'Determining if a given Context-Free Grammar is ambiguous' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 1.0,
    negative_marks: 0.33,
    explanation: 'DFA emptiness is decidable via graph reachability from start state to any accept state. CFG equivalence, CFG ambiguity, and TM halting are all undecidable.',
    difficulty: 'MEDIUM'
  },
  // ==========================================
  // GATE CS: NETWORKS & OPERATING SYSTEMS
  // ==========================================
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Computer Networks',
    topic: 'IP Subnetting',
    question_type: 'NAT',
    type: 'NAT',
    question_text: 'An IPv4 subnet has the CIDR block prefix 192.168.10.0/26. The maximum number of valid assignable host IP addresses in this subnet is ____.',
    options: null,
    correct_answer: 62,
    tolerance_min: 62.0,
    tolerance_max: 62.0,
    numerical_min: 62.0,
    numerical_max: 62.0,
    numerical_tolerance: 0.0,
    marks: 1.0,
    negative_marks: 0.0,
    explanation: 'With a /26 subnet mask, the number of host bits is 32 - 26 = 6. Total addresses = 2^6 = 64. Subtracting network address (.0) and broadcast address (.63), the assignable hosts = 64 - 2 = 62.',
    difficulty: 'EASY'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Computer Networks',
    topic: 'TCP Congestion Control',
    question_type: 'MSQ',
    type: 'MSQ',
    question_text: 'In standard TCP congestion control (Reno/Tahoe), which of the following events and transitions are correct?',
    options: [
      { id: 'A', text: 'During Slow Start, the Congestion Window (cwnd) doubles every Round-Trip Time (RTT).' },
      { id: 'B', text: 'During Congestion Avoidance, cwnd increases linearly by 1 Maximum Segment Size (MSS) per RTT.' },
      { id: 'C', text: 'Upon receiving 3 duplicate ACKs in TCP Reno, Fast Retransmit is triggered without resetting cwnd to 1 MSS.' },
      { id: 'D', text: 'When a retransmission timer expires (timeout), ssthresh is set to cwnd/2 and cwnd resets to 1 MSS.' }
    ],
    correct_answer: ['A', 'B', 'C', 'D'],
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 2.0,
    negative_marks: 0.0,
    explanation: 'All statements describe classic TCP congestion dynamics: exponential slow start, additive increase congestion avoidance, fast recovery/retransmit on 3 dup ACKs, and timeout backoff to 1 MSS.',
    difficulty: 'HARD'
  },
  {
    stream: 'CS',
    course_id: 1,
    subject: 'Operating System',
    topic: 'Deadlock Avoidance',
    question_type: 'MCQ',
    type: 'MCQ',
    question_text: 'In the Banker\'s Algorithm for Deadlock Avoidance, which data structure relationship must be satisfied for a process P_i to be allocated its requested resources safely?',
    options: [
      { id: 'A', text: 'Need_i <= Available, where Need_i = Max_i - Allocation_i' },
      { id: 'B', text: 'Allocation_i <= Available, where Allocation_i = Max_i - Need_i' },
      { id: 'C', text: 'Max_i <= Request_i' },
      { id: 'D', text: 'Available <= Need_i' }
    ],
    correct_answer: 'A',
    tolerance_min: null,
    tolerance_max: null,
    numerical_min: null,
    numerical_max: null,
    numerical_tolerance: 0,
    marks: 2.0,
    negative_marks: 0.66,
    explanation: 'A process can be satisfied in Banker\'s algorithm if its remaining need vector satisfies Need_i <= Available. When it completes, its allocated resources are returned to Available.',
    difficulty: 'MEDIUM'
  }
];

const curatedTests = [
  {
    title: 'GATE DA 2025 Full Mock Exam 1',
    description: 'Comprehensive Full Length Mock Exam for GATE Data Science & AI (DA) covering Linear Algebra, Probability, Machine Learning, AI, and Python.',
    stream: 'DA',
    course_id: 2,
    category: 'FULL_MOCK',
    subject: 'All DA Subjects',
    topic: 'Full Syllabus',
    difficulty: 'MEDIUM',
    duration: 180,
    duration_minutes: 180,
    is_custom: false,
    // Indices in sampleQuestions (0 to 16 are the 17 DA questions)
    questionIndices: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]
  },
  {
    title: 'GATE CS & DA Core Foundations Subject Test',
    description: 'Core Foundations test covering fundamental Mathematics, Probability, Algorithms, and Data Structures for both CS & DA aspirants.',
    stream: 'ALL',
    course_id: null,
    category: 'SUBJECT_TEST',
    subject: 'Core Foundations',
    topic: 'Mathematics & Algorithms',
    difficulty: 'MEDIUM',
    duration: 60,
    duration_minutes: 60,
    is_custom: false,
    // Indices for foundations: Q29..Q34 plus Q1, Q4
    questionIndices: [28, 29, 30, 31, 32, 33, 0, 3]
  },
  {
    title: 'GATE CS 2025 Full Mock Exam 1',
    description: 'Comprehensive Full Length Mock Exam for GATE Computer Science (CS) covering Algorithms, TOC, OS, COA, DBMS, and Computer Networks.',
    stream: 'CS',
    course_id: 1,
    category: 'FULL_MOCK',
    subject: 'All CS Subjects',
    topic: 'Full Syllabus',
    difficulty: 'MEDIUM',
    duration: 180,
    duration_minutes: 180,
    is_custom: false,
    // Indices for CS questions (17 to 27)
    questionIndices: [17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27]
  },
  {
    title: 'GATE DA 2024 High-Yield Paper 1',
    description: 'Official style benchmark CBT exam for GATE Data Science & AI covering Bayes Theorem, Poisson Distribution, Normal Distribution, Lasso/Ridge Regularization, K-Means, PCA, A* Search, and Normalization.',
    stream: 'DA',
    course_id: 2,
    category: 'FULL_MOCK',
    subject: 'DA High-Yield Subjects',
    topic: 'Core DA Syllabus',
    difficulty: 'HARD',
    duration: 60,
    duration_minutes: 60,
    is_custom: false,
    questionIndices: [34, 35, 36, 37, 38, 39, 40, 41, 42]
  },
  {
    title: 'GATE CS 2024 Systems & Theory Master Test',
    description: 'Advanced benchmark test for GATE Computer Science covering Master Theorem, Dijkstra Algorithm, Regular Languages, Turing Halting Problem, Subnetting, TCP Congestion Control, and Banker\'s Deadlock Avoidance.',
    stream: 'CS',
    course_id: 1,
    category: 'FULL_MOCK',
    subject: 'CS Core Systems',
    topic: 'Algorithms, TOC, OS, Networks',
    difficulty: 'HARD',
    duration: 60,
    duration_minutes: 60,
    is_custom: false,
    questionIndices: [43, 44, 45, 46, 47, 48, 49]
  }
];

/**
 * Idempotently seeds curated mock tests and question bank into PostgreSQL.
 * @param {object} [databaseClient] Optional database instance (defaults to ../db)
 */
async function seedMockTests(databaseClient) {
  const db = databaseClient || require('../db');

  try {
    // 1. Check if mock tests are already seeded
    const [existingTestCount] = await db.query(`SELECT COUNT(*) as cnt FROM mock_tests WHERE is_custom = FALSE`);
    const tCount = parseInt(existingTestCount[0]?.cnt || 0, 10);
    const [existingQCountRows] = await db.query(`SELECT COUNT(*) as cnt FROM test_questions`);
    const qCount = parseInt(existingQCountRows[0]?.cnt || 0, 10);

    if (tCount >= curatedTests.length && qCount >= sampleQuestions.length) {
      console.log(`Mock tests and question bank already seeded (${qCount} questions, ${tCount} tests). Skipping.`);
      return;
    }

    console.log('Seeding Mock Test Engine question bank and curated tests...');

    // 2. Insert mock tests first to acquire their IDs
    const createdTests = {};
    for (const testDef of curatedTests) {
      // Check if this specific test exists
      const [existing] = await db.query(`SELECT id FROM mock_tests WHERE title = ?`, [testDef.title]);
      let testId;

      if (existing.length > 0) {
        testId = existing[0].id;
      } else {
        const [insertRes] = await db.query(
          `INSERT INTO mock_tests (
            title, description, stream, course_id, category,
            subject, topic, difficulty, duration, duration_minutes,
            total_questions, total_marks, is_custom, question_ids
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?, '[]'::jsonb)
          RETURNING id`,
          [
            testDef.title,
            testDef.description,
            testDef.stream,
            testDef.course_id,
            testDef.category,
            testDef.subject,
            testDef.topic,
            testDef.difficulty,
            testDef.duration,
            testDef.duration_minutes,
            testDef.is_custom
          ]
        );
        testId = insertRes.insertId;
      }
      createdTests[testDef.title] = { id: testId, def: testDef };
    }

    // 3. Map questions to primary mock test
    const daTestId = createdTests['GATE DA 2025 Full Mock Exam 1']?.id;
    const csTestId = createdTests['GATE CS 2025 Full Mock Exam 1']?.id;
    const foundationsTestId = createdTests['GATE CS & DA Core Foundations Subject Test']?.id;
    const da2024TestId = createdTests['GATE DA 2024 High-Yield Paper 1']?.id || daTestId;
    const cs2024TestId = createdTests['GATE CS 2024 Systems & Theory Master Test']?.id || csTestId;

    const insertedQuestionIds = [];

    for (let i = 0; i < sampleQuestions.length; i++) {
      const q = sampleQuestions[i];

      // Determine primary test_id
      let assignedTestId = daTestId;
      if (i >= 17 && i <= 27) {
        assignedTestId = csTestId;
      } else if (i >= 28 && i <= 33) {
        assignedTestId = foundationsTestId;
      } else if (i >= 34 && i <= 42) {
        assignedTestId = da2024TestId;
      } else if (i >= 43) {
        assignedTestId = cs2024TestId;
      }

      // Check if question already exists by exact question_text
      const [existingQ] = await db.query(`SELECT id FROM test_questions WHERE question_text = ?`, [q.question_text]);
      let questionId;

      if (existingQ.length > 0) {
        questionId = existingQ[0].id;
      } else {
        const [qRes] = await db.query(
          `INSERT INTO test_questions (
            test_id, stream, course_id, subject, topic,
            question_type, type, question_text, options, correct_answer,
            tolerance_min, tolerance_max, numerical_min, numerical_max, numerical_tolerance,
            marks, negative_marks, explanation, difficulty
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          RETURNING id`,
          [
            assignedTestId,
            q.stream,
            q.course_id,
            q.subject,
            q.topic,
            q.question_type,
            q.type,
            q.question_text,
            q.options ? JSON.stringify(q.options) : null,
            JSON.stringify(q.correct_answer),
            q.tolerance_min,
            q.tolerance_max,
            q.numerical_min,
            q.numerical_max,
            q.numerical_tolerance,
            q.marks,
            q.negative_marks,
            q.explanation,
            q.difficulty
          ]
        );
        questionId = qRes.insertId;
      }

      insertedQuestionIds.push(questionId);
    }

    // 4. Update curated tests with their question_ids, total_questions, and total_marks
    for (const testDef of curatedTests) {
      const testInfo = createdTests[testDef.title];
      if (!testInfo) continue;

      const questionIdsForTest = testDef.questionIndices.map((idx) => insertedQuestionIds[idx]).filter(Boolean);
      let totalMarks = 0;
      for (const idx of testDef.questionIndices) {
        totalMarks += Number(sampleQuestions[idx]?.marks || 1.0);
      }

      await db.query(
        `UPDATE mock_tests
         SET question_ids = ?,
             total_questions = ?,
             total_marks = ?,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [
          JSON.stringify(questionIdsForTest),
          questionIdsForTest.length,
          totalMarks,
          testInfo.id
        ]
      );
    }

    console.log(
      `✓ Mock Test Engine successfully initialized with ${insertedQuestionIds.length} questions across ${curatedTests.length} curated mock tests.`
    );
  } catch (err) {
    console.error('Error seeding mock tests:', err);
    throw err;
  }
}

module.exports = {
  sampleQuestions,
  curatedTests,
  seedMockTests
};
