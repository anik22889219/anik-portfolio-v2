// Frontend logic for the AI Assistant
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const chatWindow = document.getElementById('chat-window');

// Automatically focus input on load
window.onload = () => chatInput.focus();

// Create a new message element
function appendMessage(sender, text) {
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', sender === 'ai' ? 'ai-message' : 'user-message');

    // Convert markdown to simple HTML if needed, or just set text
    // For simplicity, we just set textContent to prevent XSS
    messageDiv.textContent = text;

    chatWindow.appendChild(messageDiv);

    // Scroll to bottom
    chatWindow.scrollTop = chatWindow.scrollHeight;
}

// Show/hide typing indicator
function showTypingIndicator() {
    const indicator = document.createElement('div');
    indicator.classList.add('typing-indicator');
    indicator.id = 'typing';
    indicator.innerHTML = '<div class="dot"></div><div class="dot"></div><div class="dot"></div>';
    chatWindow.appendChild(indicator);
    chatWindow.scrollTop = chatWindow.scrollHeight;
}

function removeTypingIndicator() {
    const indicator = document.getElementById('typing');
    if (indicator) indicator.remove();
}

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const message = chatInput.value.trim();
    if (!message) return;

    // Display user message
    appendMessage('user', message);
    chatInput.value = '';

    // Show AI is typing
    showTypingIndicator();

    try {
        // Send to our backend API (adjust URL if backend runs elsewhere)
        const response = await fetch('http://localhost:5000/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message })
        });

        removeTypingIndicator();

        if (!response.ok) {
            throw new Error('Network response was not ok');
        }

        const data = await response.json();

        if (data.reply) {
            appendMessage('ai', data.reply);
        } else {
            appendMessage('ai', 'Something went wrong. Please try again.');
        }
    } catch (error) {
        removeTypingIndicator();
        appendMessage('ai', 'Error connecting to the AI brain.');
        console.error('Chat error:', error);
    }
});
