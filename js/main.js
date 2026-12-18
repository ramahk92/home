// ===== Shared profile statistics: single source of truth =====
// Update these values here only. Every page using data-profile-stat will update automatically.
const profileStats = Object.freeze({
    publications: '37',
    citations: '220+',
    yearsExperience: '5+',
    phdStatus: 'Ph.D.',
    btechProjects: '7',
    patents: '0'
});

document.querySelectorAll('[data-profile-stat]').forEach(element => {
    const key = element.dataset.profileStat;
    if (Object.prototype.hasOwnProperty.call(profileStats, key)) {
        element.textContent = profileStats[key];
    }
});

document.querySelectorAll('[data-profile-summary]').forEach(element => {
    element.textContent = profileStats.publications + ' publications and ' +
        profileStats.citations + ' citations in power systems and control engineering.';
});

// ===== Research publications: render from data/publications.json =====
(function initPublications() {
    const publicationLists = document.querySelectorAll('[data-publication-list]');
    if (!publicationLists.length) return;

    function appendAuthors(container, authors) {
        const names = String(authors || '').split(',').map(name => name.trim()).filter(Boolean);
        names.forEach((name, index) => {
            if (index > 0) container.appendChild(document.createTextNode(', '));
            if (name === 'Ram Kumar') {
                const strong = document.createElement('strong');
                strong.textContent = name;
                container.appendChild(strong);
            } else {
                container.appendChild(document.createTextNode(name));
            }
        });
    }

    function renderPublication(item, type) {
        const li = document.createElement('li');
        li.className = 'pub-item';

        appendAuthors(li, item.authors);
        li.appendChild(document.createTextNode('. ' + item.title + '. '));

        if (item.venue) {
            if (type === 'conference') {
                li.appendChild(document.createTextNode('In '));
            }
            const em = document.createElement('em');
            em.textContent = item.venue;
            li.appendChild(em);
        }

        const details = [];
        if (type === 'journal') {
            if (item.volume) details.push('Vol. ' + item.volume);
            if (item.issue) details.push('No. ' + item.issue);
        }
        if (item.pages) {
            details.push(/^Article\b/i.test(item.pages) ? item.pages : 'pp. ' + item.pages);
        }

        if (details.length) {
            li.appendChild(document.createTextNode((item.venue ? ', ' : '') + details.join(', ')));
        }

        if (item.year) {
            li.appendChild(document.createTextNode(' (' + item.year + ').'));
        }

        if (item.doi) {
            li.appendChild(document.createTextNode(' '));
            const link = document.createElement('a');
            link.href = item.doi;
            link.target = '_blank';
            link.rel = 'noopener';
            link.textContent = 'doi:' + item.doi.replace(/^https?:\/\/doi\.org\//i, '');
            li.appendChild(link);
        }

        return li;
    }

    fetch('data/publications.json', { cache: 'no-cache' })
        .then(response => {
            if (!response.ok) throw new Error('Unable to load publications data.');
            return response.json();
        })
        .then(data => {
            publicationLists.forEach(list => {
                const type = list.dataset.publicationList;
                const items = Array.isArray(data[type]) ? [...data[type]] : [];
                items.sort((a, b) => Number(b.year || 0) - Number(a.year || 0));

                list.replaceChildren();
                items.forEach(item => list.appendChild(renderPublication(item, type)));

                const countTarget = document.querySelector('[data-publication-count="' + type + '"]');
                if (countTarget) countTarget.textContent = items.length;
            });
        })
        .catch(() => {
            publicationLists.forEach(list => {
                list.replaceChildren();
                const errorItem = document.createElement('li');
                errorItem.className = 'pub-item';
                errorItem.textContent = 'Publication data could not be loaded.';
                list.appendChild(errorItem);
            });
        });
})();

// ===== Navbar: shadow state on scroll (nav itself is always visible — fixes
// the old bug where it stayed hidden until the user scrolled 60% of the
// viewport, which meant it never appeared at all on short pages) =====
const navbar = document.getElementById('navbar');
if (navbar) {
    window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 20);
    });
}

function toggleMenu() {
    document.getElementById('navLinks').classList.toggle('open');
}
function closeMenu() {
    document.getElementById('navLinks').classList.remove('open');
}

// Security hardening: bind interactions from JavaScript instead of inline HTML handlers.
const mobileMenuButton = document.querySelector('.mobile-menu-btn');
if (mobileMenuButton) {
    mobileMenuButton.addEventListener('click', toggleMenu);
}
document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', closeMenu);
});

// ===== Highlight the current page in the nav (replaces the old scroll-spy
// logic, which only worked for in-page anchors and broke once the site was
// split into separate pages) =====
(function highlightActiveNav() {
    const currentPage = document.body.dataset.page;
    if (!currentPage) return;
    document.querySelectorAll('.nav-links a[data-page]').forEach(link => {
        if (link.dataset.page === currentPage) link.classList.add('active');
    });
})();

// ===== Home: latest-updates slideshow (auto-rotating carousel) =====
(function initUpdatesSlideshow() {
    const track = document.getElementById('slideshowTrack');
    const dotsWrap = document.getElementById('slideDots');
    if (!track || !dotsWrap) return;

    const slides = Array.from(track.children);
    let current = 0;
    let autoTimer;

    slides.forEach((_, i) => {
        const dot = document.createElement('button');
        dot.className = 'slide-dot' + (i === 0 ? ' active' : '');
        dot.setAttribute('aria-label', 'Go to slide ' + (i + 1));
        dot.addEventListener('click', () => goToSlide(i));
        dotsWrap.appendChild(dot);
    });
    const dots = Array.from(dotsWrap.children);

    function goToSlide(index) {
        current = (index + slides.length) % slides.length;
        track.style.transform = 'translateX(-' + (current * 100) + '%)';
        dots.forEach((d, i) => d.classList.toggle('active', i === current));
    }

    window.changeSlide = (dir) => { goToSlide(current + dir); resetAutoRotate(); };

    const previousButton = document.querySelector('.slide-arrow.prev');
    const nextButton = document.querySelector('.slide-arrow.next');
    if (previousButton) previousButton.addEventListener('click', () => window.changeSlide(-1));
    if (nextButton) nextButton.addEventListener('click', () => window.changeSlide(1));

    function resetAutoRotate() {
        clearInterval(autoTimer);
        autoTimer = setInterval(() => goToSlide(current + 1), 5000);
    }

    const slideshow = document.getElementById('updatesSlideshow');
    if (slideshow) {
        slideshow.addEventListener('mouseenter', () => clearInterval(autoTimer));
        slideshow.addEventListener('mouseleave', resetAutoRotate);
    }
    resetAutoRotate();
})();

// ===== Reveal-on-scroll animation =====
const observerOptions = { threshold: 0.1, rootMargin: '0px 0px -50px 0px' };
const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) entry.target.classList.add('active');
    });
}, observerOptions);
document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

// ===== Resource tabs used on subject sub-pages (Syllabus / Notes / Lab
// Manuals / Assignments / Quiz & Test) =====
document.querySelectorAll('.resource-tabs').forEach(wrapper => {
    const buttons = wrapper.querySelectorAll('.tab-btn');
    const panels = wrapper.querySelectorAll('.tab-panel');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            buttons.forEach(b => b.classList.remove('active'));
            panels.forEach(p => p.classList.remove('active'));
            btn.classList.add('active');
            const target = wrapper.querySelector('.tab-panel[data-tab="' + btn.dataset.tab + '"]');
            if (target) target.classList.add('active');
        });
    });
});

// ===== Resource downloads (Notes / Lab Manuals / Assignments / Quiz PDFs) —
// open in a new tab (fallback) and save using the resource's own title as
// the downloaded filename instead of the raw files/xxx.pdf name =====
document.querySelectorAll('.resource-item').forEach(item => {
    const link = item.querySelector('.resource-download');
    const titleEl = item.querySelector('.resource-info h4');
    if (!link || !titleEl) return;
    link.setAttribute('target', '_blank');
    link.setAttribute('rel', 'noopener');
    const ext = (link.getAttribute('href').split('.').pop() || 'pdf').split(/[?#]/)[0];
    const safeName = titleEl.textContent.trim().replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ');
    link.setAttribute('download', safeName + '.' + ext);
});

// ===== Contact form handler — Web3Forms =====
// Guarded with a null-check because contactForm only exists on contact.html;
// previously this threw "Cannot read properties of null" and silently broke
// every script below it whenever the shared script ran on other pages.
const contactForm = document.getElementById('contactForm');
if (contactForm) {
    contactForm.addEventListener('submit', async function (e) {
        e.preventDefault();
        const status = document.getElementById('formStatus');
        const btn = this.querySelector('.btn-submit');

        // Prevent duplicate submissions.
        if (btn.disabled) return;

        const name = document.getElementById('cf-name').value.trim();
        const email = document.getElementById('cf-email').value.trim();
        const subject = document.getElementById('cf-subject').value;
        const message = document.getElementById('cf-message').value.trim();

        if (!name || !email || !subject || !message) {
            status.className = 'form-status error';
            status.textContent = 'Please fill in all required fields.';
            return;
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            status.className = 'form-status error';
            status.textContent = 'Please enter a valid email address.';
            return;
        }

        // Retain the existing honeypot as an additional check.
        if (this.querySelector('[name="botcheck"]')?.checked) {
            status.className = 'form-status error';
            status.textContent = 'Unable to submit the form.';
            return;
        }

        // Fail closed if CAPTCHA is unavailable or incomplete.
        const captchaResponse = this.querySelector(
            '[name="h-captcha-response"]'
        );

        if (!window.hcaptcha || !captchaResponse) {
            status.className = 'form-status error';
            status.textContent =
                'Security verification is unavailable. Please reload the page or email directly.';
            return;
        }

        if (!captchaResponse.value.trim()) {
            status.className = 'form-status error';
            status.textContent =
                'Please complete the security verification before sending your message.';
            return;
        }

        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending…';
        status.className = 'form-status';

        try {
            const formData = new FormData(this);
            formData.set('h-captcha-response', captchaResponse.value);
            formData.set('subject', 'New Contact [' + subject + '] — Prof. Ram Kumar');

            const res = await fetch('https://api.web3forms.com/submit', {
                method: 'POST',
                body: formData
            });
            const data = await res.json();

            if (res.ok && data.success) {
                status.className = 'form-status success';
                status.textContent = 'Thank you, ' + name + '! Your message has been sent successfully.';
                this.reset();
            } else {
                throw new Error(data.message || 'Submission failed.');
            }
        } catch (err) {
            status.className = 'form-status error';
            status.textContent = 'Something went wrong. Please email directly at ramahk92@geckhagaria.org.in';
        } finally {
            // CAPTCHA tokens must not be reused after a submission attempt.
            captchaResponse.value = '';
            try {
                if (window.hcaptcha &&
                    typeof window.hcaptcha.reset === 'function') {
                    window.hcaptcha.reset();
                }
            } catch {
                // Keep the submit button usable even if reset fails.
                // The empty token prevents submission until reverified.
            }

            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Message';
        }
    });
}

// ===== Footer copyright year, always current instead of hardcoded =====
document.querySelectorAll('.copyright-year').forEach(el => {
    el.textContent = new Date().getFullYear();
});
