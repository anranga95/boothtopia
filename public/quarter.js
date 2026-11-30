"use strict";
const roles = ["student", "professor", "bursar"];
const labels = { student: "Student", professor: "Professor", bursar: "Bursar" };
const money = (n) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);
const number = (n) => Number(n.toFixed(2)).toString();
const fmt = (role, n) => role === "professor" ? number(n) + " UCBP" : money(n);
const opportunities = [
    { brief: "Orientation case", pledge: 650, cost: 260, paper: .18, career: 230, classValue: 370 },
    { brief: "Employer roundtable", pledge: 1000, cost: 420, paper: .17, career: 350, classValue: 300 },
    { brief: "Journal deadline", pledge: 850, cost: 380, paper: .46, career: 190, classValue: 370 },
    { brief: "Field interviews", pledge: 700, cost: 370, paper: .14, career: 320, classValue: 330 },
    { brief: "Midterm review", pledge: 600, cost: 430, paper: .25, career: 170, classValue: 510 },
    { brief: "Client brief", pledge: 1250, cost: 480, paper: .20, career: 450, classValue: 300 },
    { brief: "Faculty colloquium", pledge: 880, cost: 370, paper: .39, career: 300, classValue: 360 },
    { brief: "Alumni interviews", pledge: 1050, cost: 440, paper: .18, career: 340, classValue: 350 },
    { brief: "Working paper deadline", pledge: 680, cost: 470, paper: .45, career: 240, classValue: 400 },
    { brief: "Industry showcase", pledge: 1500, cost: 580, paper: .23, career: 520, classValue: 330 }
];
// Synthetic weekly context. Index 0 is orientation; amounts are marginal values.
const context = {
    networking: [260, 250, 210, 500, 200, 300, 235, 540, 250, 350],
    life: [280, 220, 240, 230, 260, 250, 210, 300, 540, 330],
    group: [320, 250, 230, 330, 250, 740, 260, 340, 390, 380],
    prep: [1.8, 1.9, 2.1, 1.6, 4.4, 2.1, 1.8, 1.9, 2.1, 1.7],
    lecture: [1.6, 1.5, 1.9, 3.9, 2.1, 2.7, 2.4, 2.2, 2.8, 2.3],
    aidPriority: [1.8, 1.1, 1.1, 1.2, 1.1, 1.2, 1.1, 1.1, 2.1, 1.1],
    techCredit: [180, 190, 180, 200, 450, 200, 190, 190, 180, 190],
    marketP: [.34, .36, .37, .72, .32, .4, .38, .36, .36, .4],
    marketUp: [true, false, true, true, false, true, false, true, false, true]
};
const HOURS = 40;
const scenarios = [
    { id: "harper", category: "Faculty & student time", name: "Winter baseline", research: 1, mentor: 1, donor: 1, aid: 1, market: 0 },
    { id: "mentor", category: "Faculty & student time", name: "Mentoring incentive", research: 1, mentor: 1.5, donor: 1, aid: 1, market: 0 },
    { id: "donors", category: "Development & access", name: "Research matching gifts", research: 1, mentor: 1, donor: 1.5, aid: 1, market: 0 },
    { id: "aid", category: "Development & access", name: "Scholarship mandate", research: 1, mentor: 1, donor: 1, aid: 1.6, market: 0 },
    { id: "risk", category: "Endowment risk", name: "Equity downside", research: 1, mentor: 1, donor: 1, aid: 1, market: -.16 },
    { id: "growth", category: "Endowment risk", name: "Equity upside", research: 1, mentor: 1, donor: 1, aid: 1, market: .16 }
];
const rate = (id, label, first, floor = 0) => ({ id, label, first, floor });
const marginal = (m, h) => m.id === "equity" || m.id === "bonds" ? m.first * .75 ** h : m.first / (1 + h / 4);
function yieldFrom(m, h) {
    let value = 0;
    for (let n = 0; n < h; n++)
        value += marginal(m, n);
    return value;
}
function allocate(menu, transfers = []) {
    const hours = Object.fromEntries(menu.map(m => [m.id, m.floor]));
    for (let left = HOURS - Object.values(hours).reduce((a, b) => a + b, 0); left > 0; left--) {
        const best = menu.reduce((a, b) => marginal(b, hours[b.id]) > marginal(a, hours[a.id]) ? b : a);
        hours[best.id]++;
    }
    for (const { from, to } of transfers) {
        const source = menu.find(m => m.id === from);
        if (source && to in hours && hours[from] > source.floor) {
            hours[from]--;
            hours[to]++;
        }
    }
    return hours;
}
function kelly(p, g, l) {
    const f = Math.min(.25, .5 * Math.max(0, Math.min(1, p / l - (1 - p) / g)));
    return { f, ce: Math.expm1(p * Math.log1p(f * g) + (1 - p) * Math.log1p(-f * l)), g, l };
}
function resolveQuarter(scenario = scenarios[0], edits = {}, fixed = {}) {
    let endowment = 3000, cashToDate = 0, credit = 0;
    const totals = { professor: 0, bursar: 0, student: 0 };
    return opportunities.map((o, i) => {
        const week = i + 1;
        const prof = [rate("research", "Research", 12 * o.paper * scenario.research), rate("mentor", "Mentor", (i === 1 ? 4.5 : 2.2) * scenario.mentor),
            rate("prep", "Prepare class", context.prep[i]), rate("lecture", "Guest lecture", context.lecture[i])];
        const P = fixed[week]?.professor ?? allocate(prof, edits[week + "-professor"]);
        const equity = kelly(Math.max(.01, context.marketP[i] + scenario.market), .2, .1), bond = kelly(.6, .04, .02);
        // The research portfolio sets donor value. Student help is forecast from four hours of project work.
        const pledgeRate = scenario.donor * o.pledge / 12;
        const facultyEvidence = .55 + P.research * .045;
        const developmentCost = 12;
        const burs = [rate("payroll", "Payroll", 0, 8),
            rate("fundraise", "Fundraise", Math.max(0, pledgeRate * facultyEvidence * 1.08 - developmentCost)),
            rate("tech", "Campus tech", context.techCredit[i] / 7), rate("aid", "Scholarships", 25 * context.aidPriority[i] * scenario.aid),
            rate("equity", "Equity sleeve", endowment * equity.ce * .25), rate("bonds", "Bond sleeve", endowment * bond.ce * .25)];
        const B = fixed[week]?.bursar ?? allocate(burs, edits[week + "-bursar"]);
        const stu = [rate("recruit", "Recruit", o.career / 4 + P.mentor * 5 + B.fundraise * .7),
            rate("study", "Study", o.classValue / 4 + P.prep * 1.4 + B.tech * 1.2),
            rate("network", "Network", context.networking[i] / 4 + P.lecture * 2),
            rate("life", "Life XP", context.life[i] / 4), rate("group", "Club project", context.group[i] / 4 + P.mentor * 1.2)];
        const S = fixed[week]?.student ?? allocate(stu, edits[week + "-student"]);
        const campaignUnits = yieldFrom(rate("effort", "", 1), B.fundraise);
        const gifts = campaignUnits * pledgeRate * facultyEvidence * (1 + .02 * S.group);
        const aid = 12 * B.aid, tech = 10 * B.tech;
        const investment = endowment * ((1 - .75 ** B.equity) * equity.f * (context.marketUp[i] ? equity.g : -equity.l) + (1 - .75 ** B.bonds) * bond.f * (context.marketUp[i] ? bond.g : -bond.l));
        const cash = gifts - developmentCost * campaignUnits - tech - aid + investment;
        endowment += investment;
        const research = yieldFrom(prof[0], P.research) / 12 / scenario.research * 2000;
        const utility = { professor: prof.reduce((v, m) => v + yieldFrom(m, P[m.id]), 0),
            student: stu.reduce((v, m) => v + yieldFrom(m, S[m.id]), 0) - 40 * 25 + aid,
            bursar: cash + yieldFrom(burs[2], B.tech) + tech + yieldFrom(burs[3], B.aid) + aid };
        cashToDate += cash;
        credit += research;
        for (const r of roles)
            totals[r] += utility[r];
        const hours = { student: S, professor: P, bursar: B }, menu = { student: stu, professor: prof, bursar: burs };
        const focus = { professor: P.research > P.mentor ? "research" : "mentor", student: S.study > S.recruit ? "study" : "recruit", bursar: "fundraise" };
        const impact = { professor: P.research + "h research · " + P.mentor + "h mentoring · " + money(research) + " research value.",
            bursar: money(gifts) + " expected gifts on faculty work with " + S.group + "h of student project support.",
            student: S.recruit + "h recruiting · " + S.study + "h studying · " + money(aid) + " in scholarship support." };
        return { index: week, brief: o.brief, date: new Date(Date.UTC(2027, 0, 4 + 7 * i)).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
            hours, menu, focus, impact, utility, totals: { ...totals }, research, gifts, cash, aid, endowment, cashToDate, credit,
            weeklyBooth: utility.student + cash + research, booth: totals.student + cashToDate + credit,
            messages: roles.map(role => ({ role, text: impact[role] })) };
    });
}
const quarter = resolveQuarter();
// Test unilateral one-hour deviations with peers and opening wealth held fixed.
function improvingRoles(week, scenario, edits) {
    return roles.filter(role => week.menu[role].some(from => week.hours[role][from.id] > from.floor &&
        week.menu[role].some(to => {
            if (to.id === from.id || to.id === "payroll")
                return false;
            const hours = { ...week.hours, [role]: { ...week.hours[role] } };
            hours[role][from.id]--;
            hours[role][to.id]++;
            const alternative = resolveQuarter(scenario, edits, { [week.index]: hours })[week.index - 1];
            return alternative.utility[role] > week.utility[role] + 1e-8;
        })));
}
