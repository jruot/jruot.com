if (document.readyState === 'loading') {
	document.addEventListener('DOMContentLoaded', initContactForm);
} else {
	initContactForm();
}

function initContactForm() {
	const contactForm = document.querySelector('.js-contact-form');
	if (!contactForm) {
		return;
	}

	const statusContainer = contactForm.closest('.page') || document;
	const submitButton = contactForm.querySelector('button[type="submit"]');
	const statusElement = statusContainer.querySelector('.form-status');
	const verificationError = contactForm.querySelector('.verification-error');
	const widget = contactForm.querySelector('.contact-verification');
	if (widget) {
		initVerification(widget, verificationError, statusElement);
	}

	contactForm.addEventListener('submit', async (event) => {
		event.preventDefault();
		if (submitButton.disabled) {
			return;
		}

		const endpoint = resolveEndpoint(contactForm);
		if (!endpoint) {
			setStatus('error', 'Sorry, the contact form is not configured yet.');
			return;
		}

		const formData = new FormData(contactForm);
		const payload = {
			name: String(formData.get('name') || '').trim(),
			email: String(formData.get('email') || '').trim(),
			message: String(formData.get('message') || '').trim(),
			turnstileToken: String(formData.get('cf-turnstile-response') || '').trim(),
			honeypot: String(formData.get('company') || '').trim(),
			sourceUrl: window.location.href,
		};

		if (!payload.turnstileToken) {
			if (verificationError && !verificationError.hidden) {
				verificationError.querySelector('button').focus();
			} else {
				setStatus('verifying', 'Verification is still in progress. Complete any prompt, then try sending again.');
			}
			return;
		}

		setBusy(true);
		setStatus('pending', 'Please wait while your message is being sent...');

		try {
			const response = await fetch(endpoint, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					Accept: 'application/json',
				},
				body: JSON.stringify(payload),
			});

			const data = await readJson(response);
			if (!response.ok || !data.ok) {
				setStatus('error', data.message || 'Sorry, we could not send your message. Please try again.');
				resetTurnstile();
				return;
			}

			contactForm.reset();
			resetTurnstile();
			setStatus('success', 'Thank you. Message sent.');
		} catch {
			setStatus('error', 'Sorry, there was a network issue while sending your message. Please try again.');
			resetTurnstile();
		} finally {
			setBusy(false);
		}
	});

	function setBusy(isBusy) {
		if (submitButton) {
			submitButton.disabled = isBusy;
			submitButton.textContent = isBusy ? 'Sending...' : 'Send message';
		}
	}

	function setStatus(state, text) {
		if (!statusElement) {
			return;
		}

		statusElement.textContent = text;
		statusElement.dataset.state = state;
	}

	function resetTurnstile() {
		if (window.turnstile && typeof window.turnstile.reset === 'function') {
			window.turnstile.reset();
		}
	}
}

function initVerification(widget, errorPanel, status) {
	let widgetId;
	let script;
	const retry = errorPanel.querySelector('button');
	retry.addEventListener('click', load);
	load();

	function clearVerificationStatus() {
		if (status?.dataset.state === 'verifying') {
			status.textContent = '';
			delete status.dataset.state;
		}
	}

	function showError() {
		clearVerificationStatus();
		errorPanel.hidden = false;
		return true;
	}

	function render() {
		try {
			if (widgetId !== undefined) {
				window.turnstile.reset(widgetId);
				return;
			}
			widgetId = window.turnstile.render(widget, {
				sitekey: widget.dataset.sitekey,
				action: widget.dataset.action,
				appearance: 'interaction-only',
				size: widget.clientWidth < 300 ? 'compact' : 'flexible',
				theme: 'dark',
				retry: 'never',
				'error-callback': showError,
				callback: () => {
					errorPanel.hidden = true;
					clearVerificationStatus();
				},
			});
		} catch {
			showError();
		}
	}

	function load() {
		errorPanel.hidden = true;
		if (window.turnstile) {
			render();
			return;
		}

		if (script) {
			script.onload = null;
			script.onerror = null;
			script.remove();
		}
		script = document.createElement('script');
		script.src = widget.dataset.script;
		const timeout = window.setTimeout(showError, 15000);
		script.onload = () => {
			window.clearTimeout(timeout);
			if (window.turnstile) {
				errorPanel.hidden = true;
				render();
			} else {
				showError();
			}
		};
		script.onerror = () => {
			window.clearTimeout(timeout);
			showError();
		};
		document.head.append(script);
	}
}

function resolveEndpoint(form) {
	const primary = form.dataset.contactEndpoint || '';
	const local = form.dataset.contactLocalEndpoint || '';
	const isLocalHost = ['localhost', '127.0.0.1'].includes(window.location.hostname);

	if (isLocalHost && local) {
		return local;
	}

	return primary;
}

async function readJson(response) {
	try {
		return await response.json();
	} catch {
		return {};
	}
}
