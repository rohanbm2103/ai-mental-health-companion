import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Loader2,
  Send,
  CheckCircle,
  ChevronLeft,
  Sparkles
} from 'lucide-react';

//--- CONFIGURATION --
// Provide your Gemini API Key here or use environment/secure storage
const API_KEY = 'INSERT_KEY_HERE';

export default function App() {
  const [view, setView] = useState('onboarding');
  const [userData, setUserData] = useState({ name: '', stress: 5, goal: '' });
  const [aiPlan, setAiPlan] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(function () {
    try {
      var saved = localStorage.getItem('mind_user');
      if (saved) {
        setUserData(JSON.parse(saved));
        setView('dashboard');
      }
    } catch (e) {
      console.warn('localStorage read failed', e);
    }
  }, []);

  function finishOnboarding(data) {
    setUserData(data);
    try { localStorage.setItem('mind_user', JSON.stringify(data)); } catch (e) {}
    generatePlan(data);
  }

  async function generatePlan(data) {
    setLoading(true);
    setView('generating');

    var prompt = "Act as a compassionate therapist and return ONLY valid JSON.\n" +
      "User: " + data.name + "\n" +
      "Stress Level: " + data.stress + "/10\n" +
      "Goal: " + data.goal + "\n\n" +
      "Return a single JSON object with this shape:\n{ \"title\": \"Short Title\", \"steps\": [\"Step 1\", \"Step 2\"] }";

    try {
      if (!API_KEY || API_KEY.indexOf('INSERT') !== -1) throw new Error('No API key provided');

      var res = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=' + API_KEY,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        }
      );

      if (!res.ok) throw new Error('API error: ' + res.status);

      var result = await res.json();
      var text = (result && result.candidates && result.candidates[0] && result.candidates[0].content && result.candidates[0].content.parts && result.candidates[0].content.parts[0] && result.candidates[0].content.parts[0].text) || '';

      var match = text.match(/\{[\s\S]*\}/);
      var parsed = match ? JSON.parse(match[0]) : null;

      if (parsed && parsed.title && Array.isArray(parsed.steps)) {
        setAiPlan(parsed);
      } else {
        throw new Error('Invalid JSON from model');
      }

      setView('dashboard');
    } catch (e) {
      console.warn('AI plan generation failed:', e);
      setAiPlan({ title: 'Mindfulness Starter', steps: ['Take 5 deep breaths', 'Drink water', 'Write one short goal'] });
      setView('dashboard');
    } finally {
      setLoading(false);
    }
  }

  return (
    React.createElement('div', { className: 'min-h-screen bg-slate-50 text-slate-800 font-sans' },
      React.createElement('div', { className: 'max-w-md mx-auto bg-white min-h-screen shadow-xl relative' },
        React.createElement('header', { className: 'p-4 border-b flex items-center gap-2 text-indigo-600' },
          React.createElement(Sparkles, null),
          React.createElement('span', { className: 'font-bold text-lg' }, 'MindGuide')
        ),
        React.createElement('main', { className: 'p-4 h-[calc(100vh-64px)] overflow-y-auto' },
          view === 'onboarding' && React.createElement(Onboarding, { onFinish: finishOnboarding }),
          view === 'generating' && React.createElement(Loading, null),
          view === 'dashboard' && React.createElement(Dashboard, { user: userData, plan: aiPlan, toChat: function () { setView('chat'); } }),
          view === 'chat' && React.createElement(Chat, { user: userData, back: function () { setView('dashboard'); } })
        )
      )
    )
  );
}

// --- Subcomponents (plain JS + React.createElement)
function Onboarding(props) {
  var _a = useState({ name: '', stress: 5, goal: 'Reduce Anxiety' }), data = _a[0], setData = _a[1];

  return (
    React.createElement('div', { className: 'flex flex-col gap-6 mt-10 animate-fade-in' },
      React.createElement('h2', { className: 'text-2xl font-bold' }, "Let's get started"),

      React.createElement('div', { className: 'space-y-2' },
        React.createElement('label', { className: 'text-sm font-medium' }, 'Your Name'),
        React.createElement('input', {
          className: 'w-full p-3 border rounded-lg',
          value: data.name,
          onChange: function (e) { setData(Object.assign({}, data, { name: e.target.value })); }
        })
      ),

      React.createElement('div', { className: 'space-y-2' },
        React.createElement('label', { className: 'text-sm font-medium' }, 'Stress Level: ' + data.stress),
        React.createElement('input', {
          type: 'range', min: '1', max: '10', className: 'w-full',
          value: data.stress,
          onChange: function (e) { setData(Object.assign({}, data, { stress: e.target.value })); }
        })
      ),

      React.createElement('button', {
        onClick: function () { return props.onFinish(data); },
        disabled: !data.name,
        className: 'bg-indigo-600 text-white py-3 rounded-lg font-bold disabled:opacity-50'
      }, 'Generate My Plan')
    )
  );
}

function Dashboard(props) {
  var user = props.user, plan = props.plan, toChat = props.toChat;
  return (
    React.createElement('div', { className: 'animate-fade-in' },
      React.createElement('h1', { className: 'text-2xl font-bold mb-4' }, 'Hi, ' + (user && user.name ? user.name : 'Friend')),
      plan && React.createElement('div', { className: 'bg-indigo-50 p-5 rounded-xl mb-6 border border-indigo-100' },
        React.createElement('div', { className: 'flex items-center gap-2 mb-3 text-indigo-700' },
          React.createElement(Sparkles, { size: 18 }),
          React.createElement('h3', { className: 'font-bold' }, plan.title)
        ),
        React.createElement('ul', { className: 'space-y-3' },
          plan.steps.map(function (step, i) {
            return React.createElement('li', { key: i, className: 'flex gap-2 text-sm' },
              React.createElement(CheckCircle, { size: 16, className: 'text-green-500 mt-1 shrink-0' }),
              step
            );
          })
        )
      ),
      React.createElement('button', {
        onClick: toChat,
        className: 'w-full bg-indigo-600 text-white p-4 rounded-xl shadow-lg flex justify-between items-center'
      },
        React.createElement('span', null, 'Chat with AI Therapist'),
        React.createElement(MessageSquare, null)
      )
    )
  );
}

function Chat(props) {
  var user = props.user, back = props.back;
  var _a = useState([{ role: 'model', text: 'Hi ' + (user && user.name ? user.name : 'there') + ', I\'m here.' }]), msgs = _a[0], setMsgs = _a[1];
  var _b = useState(''), input = _b[0], setInput = _b[1];

  async function send() {
    if (!input) return;
    var newMsgs = msgs.concat({ role: 'user', text: input });
    setMsgs(newMsgs);
    setInput('');

    try {
      var res = await fetch('https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=' + API_KEY, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: input }] }] })
      });

      var data = await res.json();
      var reply = (data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts && data.candidates[0].content.parts[0] && data.candidates[0].content.parts[0].text) || 'Connection error.';
      setMsgs(newMsgs.concat({ role: 'model', text: reply }));
    } catch (e) {
      setMsgs(newMsgs.concat({ role: 'model', text: 'Connection error.' }));
    }
  }

  return (
    React.createElement('div', { className: 'flex flex-col h-full' },
      React.createElement('button', { onClick: back, className: 'mb-4 flex items-center text-slate-500' },
        React.createElement(ChevronLeft, { size: 20 }), ' Back'
      ),
      React.createElement('div', { className: 'flex-1 overflow-y-auto space-y-4 mb-4' },
        msgs.map(function (m, i) {
          var style = 'p-3 rounded-lg max-w-[80%] ' + (m.role === 'user' ? 'bg-indigo-600 text-white self-end ml-auto' : 'bg-slate-100');
          return React.createElement('div', { key: i, className: style }, m.text);
        })
      ),
      React.createElement('div', { className: 'flex gap-2' },
        React.createElement('input', { className: 'flex-1 border p-2 rounded-lg', value: input, onChange: function (e) { setInput(e.target.value); } }),
        React.createElement('button', { onClick: send }, React.createElement(Send, { className: 'text-indigo-600' }))
      )
    )
  );
}

function Loading() {
  return React.createElement('div', { className: 'flex h-full items-center justify-center' }, React.createElement(Loader2, { className: 'animate-spin text-indigo-600', size: 40 }));
}
