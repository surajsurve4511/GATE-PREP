const express = require('express');
const router = express.Router();
const { authMiddleware } = require('../middleware/auth');
const { enforceParentalRules } = require('../middleware/parentalRules');

router.post(['/chat', '/ai/chat'], authMiddleware, enforceParentalRules('BLOCK_AI'), async (req, res) => {
  const { prompt, systemInstruction } = req.body;
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return res.status(500).json({ error: "API Key not configured" });
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
    systemInstruction: { parts: [{ text: systemInstruction || "You are a helpful GATE tutor." }] }
  };

  try {
    // using dynamic import for node-fetch if needed or built-in fetch for Node 18+
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || "No response from AI.";
    res.json({ response: text });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
