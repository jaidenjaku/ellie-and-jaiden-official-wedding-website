// PHONE MENU: opens and closes it. Used by every page. No need to edit.

const menuBar = document.querySelector('.menu-bar');
const plusButton = document.querySelector('.plus-button');

function setMenu(open) {
  menuBar.classList.toggle('open', open);
  document.body.classList.toggle('menu-is-open', open);
  plusButton.setAttribute('aria-expanded', open);
}

// Tap the plus to open, tap again to close
plusButton.addEventListener('click', () => setMenu(!menuBar.classList.contains('open')));

// Tapping any link closes the menu
document.querySelectorAll('.menu-links a').forEach(link => {
  link.addEventListener('click', () => setMenu(false));
});

// The Escape key closes it too
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuBar.classList.contains('open')) {
    setMenu(false);
    plusButton.focus();
  }
});
