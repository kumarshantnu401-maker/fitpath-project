// ================================================
// FitLife Website - Main JavaScript
// Handles: navigation, animations, slider, form
// ================================================


// ================================================
// MOBILE HAMBURGER MENU TOGGLE
// Opens/closes the mobile navigation menu
// ================================================

// Get references to the hamburger icon and the nav links list
const hamburger = document.getElementById('hamburger');
const navLinks = document.getElementById('navLinks');

// Toggle 'active' class on both elements when hamburger is clicked
hamburger.addEventListener('click', () => {
    hamburger.classList.toggle('active');  // Animate the X icon
    navLinks.classList.toggle('active');   // Show/hide the nav menu
});

// Close the mobile menu when any nav link is clicked
// (so the menu disappears after navigating to a section)
document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', () => {
        hamburger.classList.remove('active');
        navLinks.classList.remove('active');
    });
});


// ================================================
// NAVBAR SCROLL EFFECT
// Adds a solid background to the navbar when the
// user scrolls past a certain point (50px)
// ================================================

const navbar = document.getElementById('navbar');

window.addEventListener('scroll', () => {
    // If scrolled more than 50px, add the 'scrolled' class (dark bg + blur)
    if (window.scrollY > 50) {
        navbar.classList.add('scrolled');
    } else {
        navbar.classList.remove('scrolled');
    }
});


// ================================================
// ANIMATED COUNTER (Hero Stats)
// Counts up from 0 to the target number when the
// hero section is visible in the viewport
// ================================================

/**
 * Animates a number from 0 to the target value over a given duration.
 * Uses requestAnimationFrame for smooth 60fps animation.
 *
 * @param {HTMLElement} element - The DOM element whose text to update
 * @param {number} target - The final number to count up to
 * @param {number} duration - Animation duration in milliseconds
 */
function animateCounter(element, target, duration) {
    let startTime = null;  // Tracks when the animation began

    function update(currentTime) {
        // Initialize start time on first frame
        if (!startTime) startTime = currentTime;

        // Calculate how much time has elapsed (0 to 1 progress)
        const progress = Math.min((currentTime - startTime) / duration, 1);

        // Update the displayed number (rounded to nearest integer)
        element.textContent = Math.floor(progress * target);

        // Continue animating until progress reaches 1
        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    // Kick off the animation loop
    requestAnimationFrame(update);
}

// Flag to prevent the counter from running more than once
let countersAnimated = false;

/**
 * Checks if the stats section is visible in the viewport.
 * If visible (and not yet animated), starts all counters.
 */
function checkCounters() {
    const statsSection = document.querySelector('.hero-stats');
    if (!statsSection || countersAnimated) return;  // Guard clause

    // Get the position of the stats section relative to the viewport
    const rect = statsSection.getBoundingClientRect();
    const isVisible = rect.top < window.innerHeight && rect.bottom > 0;

    if (isVisible) {
        countersAnimated = true;  // Only animate once

        // Find all elements with data-target attribute and start counting
        document.querySelectorAll('.stat-number').forEach(counter => {
            const target = parseInt(counter.getAttribute('data-target'));
            animateCounter(counter, target, 2000);  // 2-second animation
        });
    }
}

// Run the check on scroll and also immediately on page load
window.addEventListener('scroll', checkCounters);
checkCounters();




// ================================================
// SCROLL REVEAL ANIMATION
// Adds 'reveal' class to sections, then activates
// them when they scroll into the viewport
// ================================================

// Select all major sections to animate on scroll
const revealElements = document.querySelectorAll(
    '.programs, .contact'
);

// Add the 'reveal' class so they start hidden (opacity: 0, translateY)
revealElements.forEach(el => el.classList.add('reveal'));

/**
 * Checks each reveal element's position.
 * If the top of the element is within 85% of the viewport height,
 * add the 'active' class to trigger the CSS fade-in animation.
 */
function handleScrollReveal() {
    revealElements.forEach(el => {
        const rect = el.getBoundingClientRect();
        // Trigger when the element enters the bottom 85% of the screen
        if (rect.top < window.innerHeight * 0.85) {
            el.classList.add('active');
        }
    });
}

// Run reveal check on scroll and on page load
window.addEventListener('scroll', handleScrollReveal);
handleScrollReveal();


// ================================================
// BACK TO TOP BUTTON
// Shows/hides a floating button based on scroll position
// Clicking it scrolls the page to the very top
// ================================================

const backToTop = document.getElementById('backToTop');

// Show/hide the button based on how far the user has scrolled
window.addEventListener('scroll', () => {
    if (window.scrollY > 500) {
        backToTop.classList.add('visible');    // Show button
    } else {
        backToTop.classList.remove('visible'); // Hide button
    }
});

// Scroll smoothly to the top when the button is clicked
backToTop.addEventListener('click', () => {
    window.scrollTo({
        top: 0,
        behavior: 'smooth'
    });
});


// ================================================
// CONTACT FORM HANDLER
// Basic form submission with a confirmation alert.
// In a real app, this would send data to a backend API.
// ================================================

const contactForm = document.getElementById('contactForm');

// Only attach handler if contact form exists on this page
if (contactForm) {
    contactForm.addEventListener('submit', async (e) => {
        // Prevent the default form submission (page reload)
        e.preventDefault();

        // Gather form data
        const inputs = contactForm.querySelectorAll('input, textarea');
        const payload = {
            name: inputs[0].value,
            email: inputs[1].value,
            subject: inputs[2].value,
            message: inputs[3].value,
        };

        // Disable submit button while sending
        const submitBtn = contactForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
        submitBtn.disabled = true;

        try {
            const res = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();

            if (data.success) {
                alert(data.message);
                contactForm.reset();
            } else {
                alert('Error: ' + (data.error || 'Something went wrong.'));
            }
        } catch (err) {
            alert('Network error. Please try again later.');
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });
}


// ================================================
// BMI CALCULATOR
// Calculates BMI from height & weight, displays
// result with color-coded bar and health tip
// ================================================

const bmiForm = document.getElementById('bmiForm');

// Only run BMI logic if we're on the BMI page
if (bmiForm) {

    // --- Gender toggle buttons ---
    // Switch active state between Male/Female buttons
    const genderBtns = document.querySelectorAll('.gender-btn');
    genderBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            genderBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });

    // --- Form submission: calculate BMI ---
    bmiForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Get the active gender
        const activeGender = document.querySelector('.gender-btn.active');
        const gender = activeGender ? activeGender.getAttribute('data-gender') : '';

        const payload = {
            gender: gender,
            age: document.getElementById('age').value,
            height: document.getElementById('height').value,
            weight: document.getElementById('weight').value,
        };

        // Disable submit button while sending
        const submitBtn = bmiForm.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Calculating...';
        submitBtn.disabled = true;

        /**
         * Helper: display the BMI result in the UI.
         */
        function showResult(bmi, category, color, position, tip) {
            document.getElementById('bmiScore').textContent = bmi;
            document.getElementById('bmiScore').style.color = color;
            document.getElementById('bmiCategory').textContent = category;
            document.getElementById('bmiCategory').style.background = color + '20';
            document.getElementById('bmiCategory').style.color = color;
            document.getElementById('bmiPointer').style.left = position + '%';
            document.getElementById('bmiTip').textContent = tip;

            document.getElementById('resultPlaceholder').style.display = 'none';
            document.getElementById('resultDisplay').style.display = 'block';
        }

        /**
         * Fallback: calculate BMI on the client side if the API is unreachable.
         */
        function calculateLocally() {
            const heightCm = parseFloat(payload.height);
            const weightKg = parseFloat(payload.weight);

            if (!isFinite(heightCm) || !isFinite(weightKg) || heightCm <= 0 || weightKg <= 0) {
                alert('Please enter valid height and weight.');
                return;
            }

            const heightM = heightCm / 100;
            const bmi = Math.round((weightKg / (heightM * heightM)) * 10) / 10;

            let category, color, tip;
            let position;

            if (bmi < 18.5) {
                category = 'Underweight'; color = '#4d96ff';
                position = (bmi / 18.5) * 25;
                tip = 'You are underweight. Consider a balanced diet rich in proteins, healthy fats, and complex carbs.';
            } else if (bmi < 25) {
                category = 'Normal Weight'; color = '#6bcb77';
                position = 25 + ((bmi - 18.5) / 6.5) * 25;
                tip = 'Great job! You are at a healthy weight. Maintain your fitness with regular exercise and a balanced diet.';
            } else if (bmi < 30) {
                category = 'Overweight'; color = '#ffd93d';
                position = 50 + ((bmi - 25) / 5) * 25;
                tip = 'You are slightly overweight. Regular cardio exercise and a calorie-controlled diet can help.';
            } else {
                category = 'Obese'; color = '#ff6b6b';
                position = Math.min(75 + ((bmi - 30) / 10) * 25, 98);
                tip = 'Your BMI indicates obesity. We recommend consulting a healthcare professional.';
            }

            showResult(bmi.toFixed(1), category, color, position, tip);
        }

        try {
            // Try server-side calculation (saves to database)
            const res = await fetch('/api/bmi', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const data = await res.json();

            if (data.success) {
                showResult(data.bmi, data.category, data.color, data.position, data.tip);
            } else {
                alert('Error: ' + (data.error || 'Something went wrong.'));
            }
        } catch (err) {
            // API unreachable — fall back to client-side calculation
            calculateLocally();
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
        }
    });

    // --- Recalculate button: reset to form view ---
    const recalcBtn = document.getElementById('recalcBtn');
    if (recalcBtn) {
        recalcBtn.addEventListener('click', () => {
            // Hide result, show placeholder
            document.getElementById('resultDisplay').style.display = 'none';
            document.getElementById('resultPlaceholder').style.display = 'block';
            // Clear the form fields
            bmiForm.reset();
            // Reset gender to Male
            genderBtns.forEach(b => b.classList.remove('active'));
            genderBtns[0].classList.add('active');
        });
    }
}


// ================================================
// SMOOTH SCROLL FOR ANCHOR LINKS
// Enhances default anchor scroll behavior with smooth
// animation and accounts for the fixed navbar height
// ================================================

document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();  // Prevent default jump-to behavior

        // Find the target section by its ID
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            // Scroll to the target with an offset for the fixed navbar
            window.scrollTo({
                top: target.offsetTop - 80,  // 80px offset for navbar height
                behavior: 'smooth'
            });
        }
    });
});


// ================================================
// ACTIVE NAV LINK HIGHLIGHTING
// Highlights the nav link corresponding to the
// section currently visible in the viewport
// ================================================

/**
 * Iterates through each section, checks if it's in the viewport,
 * and highlights the matching nav link.
 */
function highlightActiveLink() {
    const sections = document.querySelectorAll('section[id]');
    const scrollPos = window.scrollY + 100;  // Offset for early detection

    sections.forEach(section => {
        const top = section.offsetTop;
        const height = section.offsetHeight;
        const id = section.getAttribute('id');

        // Check if the current scroll position is within this section
        if (scrollPos >= top && scrollPos < top + height) {
            // Remove 'active' style from all nav links
            document.querySelectorAll('.nav-links a').forEach(link => {
                link.style.color = '';  // Reset to default CSS color
            });

            // Add active color to the matching nav link
            const activeLink = document.querySelector(`.nav-links a[href="#${id}"]`);
            if (activeLink) {
                activeLink.style.color = '#fff';  // Highlight white
            }
        }
    });
}

// Run the highlighting on scroll
window.addEventListener('scroll', highlightActiveLink);
