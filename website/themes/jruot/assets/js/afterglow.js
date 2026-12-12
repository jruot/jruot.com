// CSS handles motion. Only run it while the artwork is visible.
const artwork = document.querySelector('.afterglow');
if (artwork && 'IntersectionObserver' in window) {
	let visible = false;
	const update = () => artwork.classList.toggle('moving', visible && !document.hidden);
	const observer = new IntersectionObserver(([entry]) => {
		visible = entry.isIntersecting;
		update();
	});
	observer.observe(artwork);
	document.addEventListener('visibilitychange', update);
}
