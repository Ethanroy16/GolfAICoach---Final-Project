(() => {
    const $ = (id) => document.getElementById(id);

    // Mobile navigation toggle.
    const sidebar = $('sidebar');
    const menuToggle = $('menuToggle');

    if (sidebar && menuToggle) {
        menuToggle.addEventListener('click', () => {
            const isOpen = sidebar.classList.toggle('open');
            menuToggle.setAttribute('aria-expanded', String(isOpen));
            menuToggle.setAttribute('aria-label', isOpen ? 'Close navigation' : 'Open navigation');
        });

        document.addEventListener('click', (event) => {
            if (
                window.innerWidth <= 750 &&
                sidebar.classList.contains('open') &&
                !sidebar.contains(event.target) &&
                !menuToggle.contains(event.target)
            ) {
                sidebar.classList.remove('open');
                menuToggle.setAttribute('aria-expanded', 'false');
            }
        });
    }

    const pars = [4, 4, 3, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4, 4, 3, 4, 5];
    const si = [9, 3, 15, 1, 7, 5, 17, 11, 13, 8, 4, 18, 2, 10, 6, 16, 12, 14];

    const courses = {
        "Buncrana Golf Club": {
            location: "Buncrana, Co. Donegal",
            par: 71,
            rating: "69.8",
            slope: 119
        },
        "North West Golf Club": {
            location: "Lisfannon, Co. Donegal",
            par: 71,
            rating: "70.2",
            slope: 121
        },
        "Ballyliffin Golf Club - Old Links": {
            location: "Ballyliffin, Co. Donegal",
            par: 71,
            rating: "72.4",
            slope: 130
        },
        "Donegal Golf Club": {
            location: "Murvagh, Co. Donegal",
            par: 73,
            rating: "72.8",
            slope: 133
        },
        "Portsalon Golf Club": {
            location: "Portsalon, Co. Donegal",
            par: 72,
            rating: "71.7",
            slope: 130
        }
    };

    const getRounds = () => {
        try {
            return JSON.parse(localStorage.getItem('gacRounds') || '[]');
        } catch {
            return [];
        }
    };

    const setRounds = (rounds) => localStorage.setItem('gacRounds', JSON.stringify(rounds));

    // Add Round: build a scorecard with clickable FIR/GIR controls and live totals.
    const body = $('scorecardBody');

    if (body) {
        pars.forEach((par, index) => {
            const fir = par === 3
                ? '<span class="na">N/A</span>'
                : `<button type="button" class="tick-toggle no" data-kind="fir" aria-label="Fairway not hit">✕</button>`;

            body.insertAdjacentHTML(
                'beforeend',
                `<tr data-hole="${index + 1}" data-par="${par}">
                    <td>${index + 1}</td>
                    <td>${par}</td>
                    <td><input class="hole-score" type="number" min="1" max="15" value="${par + 1}" aria-label="Hole ${index + 1} score"></td>
                    <td>${si[index]}</td>
                    <td>${fir}</td>
                    <td><button type="button" class="tick-toggle no" data-kind="gir" aria-label="Green not hit">✕</button></td>
                    <td><input class="hole-putts" type="number" min="0" max="8" value="2" aria-label="Hole ${index + 1} putts"></td>
                    <td class="hole-points">2</td>
                </tr>`
            );
        });

        const updateTotals = () => {
            let score = 0;
            let putts = 0;
            let firHit = 0;
            let firChances = 0;
            let girHit = 0;
            let points = 0;

            body.querySelectorAll('tr').forEach(row => {
                const par = Number(row.dataset.par);
                const s = Number(row.querySelector('.hole-score').value) || 0;
                const p = Number(row.querySelector('.hole-putts').value) || 0;

                score += s;
                putts += p;

                const f = row.querySelector('[data-kind="fir"]');

                if (f) {
                    firChances++;
                    if (f.classList.contains('yes')) firHit++;
                }

                const g = row.querySelector('[data-kind="gir"]');

                if (g.classList.contains('yes')) girHit++;

                const pts = Math.max(0, Math.min(5, 2 + par - s));

                row.querySelector('.hole-points').textContent = pts;
                points += pts;
            });

            $('scoreTotal').textContent = score;
            $('puttsTotal').textContent = putts;
            $('firTotal').textContent = firChances ? Math.round(firHit / firChances * 100) + '%' : '0%';
            $('girTotal').textContent = Math.round(girHit / 18 * 100) + '%';
            $('pointsTotal').textContent = points;
        };

        body.addEventListener('click', e => {
            const btn = e.target.closest('.tick-toggle');

            if (!btn) return;

            const yes = btn.classList.toggle('yes');
            btn.classList.toggle('no', !yes);
            btn.textContent = yes ? '✓' : '✕';
            btn.setAttribute('aria-label', yes ? 'Yes' : 'No');

            updateTotals();
        });

        body.addEventListener('input', e => {
            if (e.target.matches('input')) updateTotals();
        });

        $('roundCourse')?.addEventListener('change', () => {
            const c = courses[$('roundCourse').value];

            if (!c) return;

            $('courseLocation').textContent = c.location;
            $('coursePar').textContent = c.par;
            $('courseRating').textContent = c.rating;
            $('courseSlope').textContent = c.slope;
        });

        $('resetScorecard')?.addEventListener('click', () => {
            body.querySelectorAll('tr').forEach(row => {
                const par = Number(row.dataset.par);

                row.querySelector('.hole-score').value = par + 1;
                row.querySelector('.hole-putts').value = 2;

                row.querySelectorAll('.tick-toggle').forEach(b => {
                    b.className = 'tick-toggle no';
                    b.textContent = '✕';
                });
            });

            updateTotals();

            if ($('roundMessage')) {
                $('roundMessage').textContent = 'Scorecard reset.';
            }
        });

        updateTotals();

        $('saveRound')?.addEventListener('click', () => {
            const round = {
                id: Date.now(),
                course: $('roundCourse').value,
                tees: $('roundTees').value,
                date: $('roundDate').value || new Date().toISOString().slice(0, 10),
                type: $('roundType').value,
                weather: $('roundWeather').value,
                score: Number($('scoreTotal').textContent),
                putts: Number($('puttsTotal').textContent),
                fir: $('firTotal').textContent,
                gir: $('girTotal').textContent,
                points: Number($('pointsTotal').textContent),
                holes: [...body.querySelectorAll('tr')].map(r => ({
                    hole: Number(r.dataset.hole),
                    par: Number(r.dataset.par),
                    score: Number(r.querySelector('.hole-score').value),
                    putts: Number(r.querySelector('.hole-putts').value),
                    fir: r.querySelector('[data-kind="fir"]')?.classList.contains('yes') ?? null,
                    gir: r.querySelector('[data-kind="gir"]').classList.contains('yes'),
                    points: Number(r.querySelector('.hole-points').textContent)
                }))
            };

            const rounds = getRounds();
            rounds.unshift(round);
            setRounds(rounds);

            $('roundMessage').textContent = 'Round saved in this browser prototype. Open My Rounds to view it.';
            $('roundMessage').className = 'form-message success';
        });
    }

    // Render locally saved prototype rounds into My Rounds.
    const history = $('roundHistory');

    if (history) {
        const saved = getRounds();

        saved.forEach(r => {
            const tr = document.createElement('tr');

            tr.innerHTML = `
                <td>${r.course}</td>
                <td>${r.date}</td>
                <td>${r.tees}</td>
                <td><b>${r.score}</b></td>
                <td>${r.putts}</td>
                <td>${r.points}</td>
                <td><a class="text-link" href="/RoundDetails?id=${r.id}">View →</a></td>`;

            history.prepend(tr);
        });
    }

    // Round details: show the saved scorecard when an id is supplied.
    const detailBody = $('detailScorecard');

    if (detailBody) {
        const id = new URLSearchParams(location.search).get('id');
        const saved = getRounds().find(r => String(r.id) === id);

        if (saved) {
            $('detailSubtitle').textContent = `${saved.course} · ${saved.tees} Tees · ${saved.date}`;
            $('detailScore').textContent = saved.score;
            $('detailPutts').textContent = saved.putts;
            $('detailFir').textContent = saved.fir;
            $('detailGir').textContent = saved.gir;

            detailBody.innerHTML = saved.holes.map(h => `
                <tr>
                    <td>${h.hole}</td>
                    <td>${h.par}</td>
                    <td>${si[h.hole - 1]}</td>
                    <td><b>${h.score}</b></td>
                    <td>${h.score - h.par > 0 ? '+' : ''}${h.score - h.par}</td>
                    <td>${h.fir === null ? 'N/A' : h.fir ? '✓' : '✕'}</td>
                    <td>${h.gir ? '✓' : '✕'}</td>
                    <td>${h.putts}</td>
                    <td>${h.points}</td>
                </tr>`).join('');
        } else {
            const sample = pars.map((p, i) => ({
                hole: i + 1,
                par: p,
                score: p + (i % 4 === 0 ? 2 : 1),
                putts: i % 5 === 0 ? 1 : 2,
                fir: i % 3 !== 0,
                gir: i % 4 === 1,
                points: Math.max(0, 2 + p - (p + (i % 4 === 0 ? 2 : 1)))
            }));

            detailBody.innerHTML = sample.map(h => `
                <tr>
                    <td>${h.hole}</td>
                    <td>${h.par}</td>
                    <td>${si[h.hole - 1]}</td>
                    <td><b>${h.score}</b></td>
                    <td>+${h.score - h.par}</td>
                    <td>${h.par === 3 ? 'N/A' : h.fir ? '✓' : '✕'}</td>
                    <td>${h.gir ? '✓' : '✕'}</td>
                    <td>${h.putts}</td>
                    <td>${h.points}</td>
                </tr>`).join('');
        }
    }

    // Profile and home course selection.
    const home = $('homeCourse');

    if (home) {
        const stored = localStorage.getItem('gacHomeCourse');

        if (stored && courses[stored]) home.value = stored;

        if ($('homeCourseDisplay')) {
            $('homeCourseDisplay').textContent = home.value;
        }

        home.addEventListener('change', () => {
            $('homeCourseDisplay').textContent = home.value;
        });
    }

    $('saveProfile')?.addEventListener('click', () => {
        localStorage.setItem('gacHomeCourse', home?.value || 'Buncrana Golf Club');
        $('profileMessage').textContent = 'Profile preferences saved in this browser.';
    });

    document.querySelectorAll('.set-home').forEach(btn => {
        btn.addEventListener('click', () => {
            localStorage.setItem('gacHomeCourse', btn.dataset.course);

            const msg = $('courseMessage');

            if (msg) {
                msg.textContent = btn.dataset.course + ' saved as your home course. You can view it on your Profile page.';
            }
        });
    });

    // Clickable course-analysis holes.
    $('courseHoleGrid')?.addEventListener('click', e => {
        const b = e.target.closest('button');

        if (!b) return;

        const hole = Number(b.querySelector('small').textContent.replace('Hole ', ''));

        $('holeInsight').textContent = `Hole ${hole}: sample average ${b.querySelector('b').textContent} strokes. This is illustrative data and will be calculated from your recorded scorecards in the full application.`;
    });

    // Simple local sample-response chat; no AI/API call is made.
    $('chatForm')?.addEventListener('submit', e => {
        e.preventDefault();

        const input = $('chatInput');
        const q = input.value.trim();

        if (!q) return;

        const messages = $('chatMessages');

        const user = document.createElement('div');
        user.className = 'chat-bubble user';

        const p = document.createElement('p');
        p.textContent = q;

        user.appendChild(p);
        messages.appendChild(user);

        const reply = document.createElement('div');
        reply.className = 'chat-bubble ai';

        const title = document.createElement('b');
        title.textContent = 'AI Coach';

        const answer = document.createElement('p');
        const lq = q.toLowerCase();

        answer.textContent = lq.includes('putt')
            ? 'Your sample putting average is 35.4 putts per round. Try focusing on distance control and reducing three-putts.'
            : lq.includes('driv')
                ? 'Your sample fairway percentage is 57%, with an illustrative average drive of 228 yards. Accuracy and consistent contact are useful practice priorities.'
                : lq.includes('iron') || lq.includes('gir')
                    ? 'Your sample GIR is 29%. Approach distance control and green-side recovery are areas to review.'
                    : 'Based on the sample statistics, I would review your approach play, putting consistency and scoring on the most difficult holes. The full AI Coach will use your real round history after backend integration.';

        reply.append(title, answer);
        messages.appendChild(reply);

        input.value = '';
        messages.scrollTop = messages.scrollHeight;
    });
})();