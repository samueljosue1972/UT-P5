// UT-P5 Frontend - JavaScript Puro (sin VanJS)

// Estado
let state = {
    messages: [],
    inputText: '',
    isLoading: false,
    sessionId: null,
};

// API
const API_URL = 'https://humble-space-spoon-777p9q94q97xfx5x6-8000.app.github.dev/api/chat';

// Referencias al DOM
const app = document.getElementById('app');

// Función para renderizar la interfaz
function render() {
    app.innerHTML = `
        <div class="chat-container">
            <div class="header">
                <span>🚀 UT-P5 Enlace</span>
                <span class="session-id">${state.sessionId ? `ID: ${state.sessionId.substring(0, 8)}...` : ''}</span>
            </div>
            <div class="messages" id="messages-container">
                ${state.messages.map(msg => `
                    <div class="message ${msg.isUser ? 'user' : 'assistant'}">
                        <div class="avatar">${msg.isUser ? '👨‍🚀' : '🤖'}</div>
                        <div class="bubble">${msg.text}</div>
                    </div>
                `).join('')}
                ${state.isLoading ? `<div class="typing">🤖 Escribiendo...</div>` : ''}
            </div>
            <div class="chat-input">
                <input type="text" id="message-input" placeholder="Transmite tu mensaje..." value="${state.inputText}">
                <button id="send-btn" class="send-btn">🚀 Enviar</button>
            </div>
        </div>
    `;

    // Eventos
    const input = document.getElementById('message-input');
    const sendBtn = document.getElementById('send-btn');

    input.addEventListener('input', (e) => {
        state.inputText = e.target.value;
    });

    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    });

    sendBtn.addEventListener('click', sendMessage);

    // Scroll al final
    const messagesContainer = document.getElementById('messages-container');
    if (messagesContainer) {
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
    }
}

// Función para enviar mensaje
async function sendMessage() {
    const text = state.inputText.trim();
    if (!text || state.isLoading) return;

    state.messages.push({ text, isUser: true });
    state.inputText = '';
    state.isLoading = true;
    render();

    try {
        const history = state.messages.map(msg => ({
            role: msg.isUser ? 'user' : 'assistant',
            content: msg.text
        }));

        const payload = {
            message: text,
            session_id: state.sessionId,
            history: history
        };

        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        state.messages.push({
            text: data.response,
            isUser: false
        });

        if (!state.sessionId) {
            state.sessionId = data.session_id;
        }

    } catch (error) {
        console.error('Error:', error);
        state.messages.push({
            text: '⚠️ Error de comunicación con el servidor',
            isUser: false
        });
    }

    state.isLoading = false;
    render();
}

// Iniciar la aplicación
render();