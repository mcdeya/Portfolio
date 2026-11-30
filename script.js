// ==========================================================================
// Mobile navigation
// ==========================================================================

const menuButton = document.querySelector(".menu-toggle");
const navLinks = document.querySelector(".nav-links");

if (menuButton && navLinks) {
  // Toggle the menu open/closed
  menuButton.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    menuButton.setAttribute("aria-expanded", String(open));
  });

  // Close the menu after a link is clicked
  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      navLinks.classList.remove("open");
    });
  });
}


// ==========================================================================
// Footer year
// ==========================================================================

const year = document.getElementById("year");

if (year) {
  year.textContent = new Date().getFullYear();
}