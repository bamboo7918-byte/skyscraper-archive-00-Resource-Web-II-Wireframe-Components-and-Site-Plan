// script.js
// handles the mobile hamburger menu

document.addEventListener('DOMContentLoaded', () => {

  const toggle = document.querySelector('.nav-toggle');
  const links  = document.querySelector('.nav-links');

  // click the hamburger to open/close
  if (toggle && links) {
    toggle.addEventListener('click', () => {
      toggle.classList.toggle('open');
      links.classList.toggle('open');
    });
  }

});
