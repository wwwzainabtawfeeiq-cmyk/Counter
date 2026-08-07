// script.js
let history = JSON.parse(localStorage.getItem('counter_history')) || [0];
let currentIndex = history.length - 1;
let step = 1;
let rec = null;
let shouldListen = false;
let currentLang = 'ar-SA';

function saveState() {
  localStorage.setItem('counter_history', JSON.stringify(history));
}

function addLog(msg) {
  const logBox = document.getElementById('logBox');
  const time = new Date().toLocaleTimeString();
  logBox.innerHTML = `<div class="log-item">[${time}] ${msg}</div>` + logBox.innerHTML;
}

function updateStep() {
  const val = parseInt(document.getElementById('stepValue').value);
  step = isNaN(val) || val < 1 ? 1 : val;
}

function render() {
  const currentValue = history[currentIndex];
  document.getElementById('counterDisplay').innerText = currentValue;
  document.getElementById('historyCount').innerText = `${currentIndex + 1}/${history.length}`;
  document.getElementById('undoBtn').disabled = currentIndex === 0;
  document.getElementById('redoBtn').disabled = currentIndex === history.length - 1;
  saveState();
}

function executeAction(type, payload = null, source = 'Manual') {
  let currentStep = payload !== null ? payload : step;
  let nextValue = history[currentIndex];

  if (type === 'INCREMENT') nextValue += currentStep;
  if (type === 'DECREMENT') nextValue -= currentStep;
  if (type === 'MULTIPLY') nextValue *= 2;
  if (type === 'RESET') nextValue = 0;

  history = history.slice(0, currentIndex + 1);
  history.push(nextValue);
  currentIndex++;
  render();
  addLog(`Action: ${type} (${nextValue}) via ${source}`);
}

function undo() {
  if (currentIndex > 0) {
    currentIndex--;
    render();
    addLog('Action: Undo');
  }
}

function redo() {
  if (currentIndex < history.length - 1) {
    currentIndex++;
    render();
    addLog('Action: Redo');
  }
}

function speakCurrentValue() {
  const msg = new SpeechSynthesisUtterance(`Current value is ${history[currentIndex]}`);
  window.speechSynthesis.speak(msg);
}

function quickSwitchLang() {
  currentLang = (currentLang === 'ar-SA') ? 'en-US' : 'ar-SA';
  document.getElementById('langTag').innerText = `Lang: ${currentLang === 'ar-SA' ? 'AR' : 'EN'}`;
  if (shouldListen && rec) {
    rec.stop();
  }
}

function toggleVoiceEngine() {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech) return alert("Your browser does not support Speech Recognition. Please use Google Chrome.");

  const btn = document.getElementById('voiceBtn');

  if (shouldListen) {
    shouldListen = false;
    if (rec) rec.stop();
    document.getElementById('engineStatus').innerText = "Stopped";
    btn.innerText = "Enable Voice Control";
    btn.classList.remove('listening');
    return;
  }

  shouldListen = true;
  btn.innerText = "Listening Mode Active...";
  btn.classList.add('listening');
  initRecognizer();
}

function initRecognizer() {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  rec = new Speech();
  rec.lang = currentLang;
  rec.continuous = true;
  rec.interimResults = false;

  rec.onstart = () => {
    document.getElementById('engineStatus').innerText = `Listening (${currentLang === 'ar-SA' ? 'AR' : 'EN'})...`;
  };

  rec.onresult = (e) => {
    const lastIndex = e.results.length - 1;
    const text = e.results[lastIndex][0].transcript.toLowerCase().trim();
    document.getElementById('engineStatus').innerText = `Detected: "${text}"`;

    const isIncrement = ["add", "plus", "increment", "زيد", "إضافة", "زائد", "زود", "أضف"].some(w => text.includes(w));
    const isDecrement = ["minus", "sub", "decrement", "less", "نقص", "تقليل", "ناقص", "طرح", "قلل"].some(w => text.includes(w));
    const isMultiply = ["multiply", "double", "اضرب", "ضاعف", "ضرب"].some(w => text.includes(w));
    const isUndo = ["undo", "back", "تراجع", "ارجع", "رجوع"].some(w => text.includes(w));
    const isReset = ["reset", "clear", "تصفير", "اعادة", "صفر", "مسح"].some(w => text.includes(w));

    const matchNum = text.match(/\d+/);
    const parsedNum = matchNum ? parseInt(matchNum[0]) : null;

    if (isIncrement) executeAction('INCREMENT', parsedNum, 'Voice');
    else if (isDecrement) executeAction('DECREMENT', parsedNum, 'Voice');
    else if (isMultiply) executeAction('MULTIPLY', null, 'Voice');
    else if (isUndo) undo();
    else if (isReset) executeAction('RESET', null, 'Voice');
  };

  rec.onend = () => {
    if (shouldListen) {
      initRecognizer();
    }
  };

  rec.onerror = (e) => {
    if (shouldListen && e.error !== 'aborted') {
      setTimeout(() => { if (shouldListen) initRecognizer(); }, 300);
    }
  };

  rec.start();
}

render();