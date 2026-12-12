const sections = [...document.querySelectorAll('.contents a')].map(link => ({
	link,
	heading: document.getElementById(decodeURIComponent(link.hash.slice(1))),
})).filter(section => section.heading);

if (sections.length) {
	let current;
	function updateSection() {
		let active = sections[0].link;
		for (const { link, heading } of sections) {
			if (heading.getBoundingClientRect().top > 64) break;
			active = link;
		}
		if (current !== active) {
			current?.removeAttribute('aria-current');
			active.setAttribute('aria-current', 'location');
			current = active;
		}
	}
	updateSection();
	window.addEventListener('scroll', updateSection, { passive: true });
	window.addEventListener('resize', updateSection);
}

for (const code of document.querySelectorAll('.highlight pre code')) {
	const bar = document.createElement('div');
	bar.className = 'code-bar';
	bar.textContent = code.dataset.lang || 'Code';
	code.closest('.highlight').prepend(bar);
	if (!navigator.clipboard?.writeText) continue;

	const copy = document.createElement('button');
	copy.type = 'button';
	copy.textContent = 'Copy';
	copy.setAttribute('aria-live', 'polite');
	bar.append(copy);
	let timeout;
	copy.addEventListener('click', async () => {
		try {
			await navigator.clipboard.writeText(code.textContent);
			copy.textContent = 'Copied';
		} catch {
			copy.textContent = 'Copy failed';
		}
		clearTimeout(timeout);
		timeout = setTimeout(() => { copy.textContent = 'Copy'; }, 2000);
	});
}
