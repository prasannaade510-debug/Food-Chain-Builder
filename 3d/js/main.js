(function (global) {
  'use strict';

  var CREATURE_SVGS = {
    grass: '<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="20,5 15,34 25,34" fill="#228b3b"/><polygon points="11,11 10,34 18,34" fill="#2fa349"/><polygon points="29,11 22,34 30,34" fill="#176e2c"/><circle cx="28" cy="10" r="4" fill="#e6b822"/></svg>',
    grasshopper: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="19" cy="22" rx="11" ry="5" fill="#529922"/><circle cx="29" cy="19" r="4.5" fill="#70b334"/><polyline points="16,22 10,13 6,29" fill="none" stroke="#366315" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/><line x1="31" y1="16" x2="36" y2="9" stroke="#366315" stroke-width="2" stroke-linecap="round"/><circle cx="30" cy="18" r="1.4" fill="#0f172a"/></svg>',
    frog: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="24" rx="12" ry="9" fill="#1f8e4d"/><ellipse cx="20" cy="26" rx="8" ry="5" fill="#a8e0b2"/><circle cx="14" cy="14" r="4.2" fill="#166e3a"/><circle cx="26" cy="14" r="4.2" fill="#166e3a"/><circle cx="14" cy="14" r="2.2" fill="#ffffff"/><circle cx="26" cy="14" r="2.2" fill="#ffffff"/><circle cx="14" cy="14" r="1.1" fill="#0f172a"/><circle cx="26" cy="14" r="1.1" fill="#0f172a"/></svg>',
    snake: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9,29 C8,22 20,22 21,27 C22,32 31,30 30,21 C29,14 21,15 21,12" fill="none" stroke="#c89e64" stroke-width="6" stroke-linecap="round"/><path d="M10,28 L13,26 M20,27 L24,29 M29,21 L27,18" stroke="#6b4423" stroke-width="3" stroke-linecap="round"/><circle cx="24" cy="11" r="4.5" fill="#c89e64"/><circle cx="25.5" cy="10" r="1.2" fill="#0f172a"/><line x1="29" y1="11.5" x2="34" y2="11.5" stroke="#dc2626" stroke-width="1.6" stroke-linecap="round"/></svg>',

    algae: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="31" rx="12" ry="4" fill="#217a49"/><path d="M14,31 C11,22 17,15 14,7" fill="none" stroke="#1b7a53" stroke-width="4" stroke-linecap="round"/><path d="M21,31 C24,20 18,14 22,6" fill="none" stroke="#269963" stroke-width="4" stroke-linecap="round"/><path d="M27,31 C29,23 24,18 28,11" fill="none" stroke="#165e41" stroke-width="3.5" stroke-linecap="round"/></svg>',
    shrimp: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12,26 C12,14 25,11 30,18" fill="none" stroke="#d95f2b" stroke-width="7" stroke-linecap="round"/><polygon points="8,27 15,24 12,32" fill="#b34719"/><line x1="30" y1="17" x2="36" y2="12" stroke="#b34719" stroke-width="2" stroke-linecap="round"/><circle cx="28" cy="16" r="1.6" fill="#0f172a"/></svg>',
    fish: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="21" cy="21" rx="10" ry="7" fill="#0f8a9c"/><polygon points="7,14 14,21 7,28" fill="#265985"/><polygon points="18,14 24,9 25,15" fill="#265985"/><circle cx="27" cy="19" r="1.8" fill="#ffffff"/><circle cx="27.5" cy="19" r="0.9" fill="#0f172a"/></svg>',
    heron: '<svg viewBox="0 0 40 40" aria-hidden="true"><line x1="17" y1="25" x2="17" y2="36" stroke="#d99b1e" stroke-width="2.2"/><line x1="21" y1="25" x2="21" y2="36" stroke="#d99b1e" stroke-width="2.2"/><ellipse cx="18" cy="22" rx="7" ry="4.5" fill="#cbd5e1"/><path d="M22,21 C26,18 22,12 25,9" fill="none" stroke="#e2e8f0" stroke-width="3.2" stroke-linecap="round"/><polygon points="26,8 37,10 26,12" fill="#d99b1e"/><circle cx="25.5" cy="9" r="1.2" fill="#0f172a"/></svg>',

    leaves: '<svg viewBox="0 0 40 40" aria-hidden="true"><line x1="14" y1="34" x2="24" y2="10" stroke="#694225" stroke-width="3" stroke-linecap="round"/><ellipse cx="14" cy="19" rx="6" ry="4" transform="rotate(-35 14 19)" fill="#227034"/><ellipse cx="26" cy="22" rx="6" ry="4" transform="rotate(35 26 22)" fill="#2f8a3e"/><ellipse cx="24" cy="11" rx="6" ry="4" transform="rotate(-15 24 11)" fill="#3b9e45"/></svg>',
    caterpillar: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="10" cy="25" r="4" fill="#529926"/><circle cx="16" cy="23" r="4.5" fill="#78b532"/><circle cx="22" cy="24" r="4.5" fill="#529926"/><circle cx="29" cy="21" r="5" fill="#d99b1e"/><circle cx="31" cy="20" r="1.4" fill="#0f172a"/></svg>',
    small_bird: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="18" cy="22" r="8" fill="#7c4a26"/><circle cx="22" cy="23" r="5.5" fill="#d9682b"/><circle cx="23" cy="14" r="5.5" fill="#7c4a26"/><polygon points="28,13 34,15 28,17" fill="#e6aa1e"/><circle cx="24.5" cy="13.5" r="1.3" fill="#0f172a"/></svg>',
    hawk: '<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="6,17 20,22 34,17 23,27 17,27" fill="#5c361a"/><ellipse cx="20" cy="22" rx="5.5" ry="9" fill="#6b4020"/><circle cx="20" cy="12" r="4.5" fill="#5c361a"/><polygon points="18,13 24,15 19,17" fill="#d99416"/><circle cx="21" cy="11.5" r="1.2" fill="#0f172a"/></svg>',

    plankton: '<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="19,8 23,15 19,22 15,15" fill="#179486"/><polygon points="11,19 15,24 11,29 7,24" fill="#26ab87"/><polygon points="29,18 33,23 29,28 25,23" fill="#1d8a9e"/><polygon points="20,24 24,29 20,34 16,29" fill="#2ea875"/></svg>',
    krill: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10,25 C12,16 25,14 31,19" fill="none" stroke="#d94b6c" stroke-width="5.5" stroke-linecap="round"/><polygon points="7,26 13,24 10,31" fill="#b83553"/><line x1="31" y1="18" x2="36" y2="14" stroke="#b83553" stroke-width="1.8" stroke-linecap="round"/><circle cx="29" cy="18" r="1.4" fill="#0f172a"/></svg>',
    small_fish: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="21" cy="20" rx="11" ry="5.5" fill="#1688c2"/><rect x="13" y="19" width="14" height="2.4" fill="#d9a81e"/><polygon points="6,14 13,20 6,26" fill="#0d5b85"/><circle cx="28" cy="19" r="1.5" fill="#ffffff"/></svg>',
    shark: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="21" cy="22" rx="12" ry="6" fill="#3b5875"/><polygon points="18,16 23,8 25,16" fill="#3b5875"/><polygon points="6,15 12,22 7,29" fill="#2d445c"/><circle cx="28" cy="20.5" r="1.4" fill="#0f172a"/></svg>',

    phytoplankton: '<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="20,7 26,11 26,18 20,22 14,18 14,11" fill="#10b981"/><polygon points="12,21 17,24 17,30 12,33 7,30 7,24" fill="#34d399"/><polygon points="28,20 33,23 33,29 28,32 23,29 23,23" fill="#059669"/><circle cx="20" cy="14" r="2.6" fill="#a3e635"/><circle cx="12" cy="27" r="2" fill="#a3e635"/><circle cx="28" cy="26" r="2" fill="#a3e635"/></svg>',
    zooplankton: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="20" rx="8" ry="11" fill="#818cf8" opacity="0.85"/><circle cx="20" cy="20" r="4.5" fill="#f472b6"/><path d="M14,13 C8,8 6,14 11,18" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round"/><path d="M26,13 C32,8 34,14 29,18" fill="none" stroke="#3b82f6" stroke-width="2" stroke-linecap="round"/><circle cx="18" cy="15" r="1.5" fill="#0f172a"/><circle cx="22" cy="15" r="1.5" fill="#0f172a"/></svg>',
    sardine: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="22" cy="20" rx="12" ry="4.5" fill="#cbd5e1"/><path d="M11,18 Q22,13 33,19" fill="#2563eb"/><polygon points="6,15 11,20 6,25" fill="#64748b"/><circle cx="18" cy="19" r="1.2" fill="#1e293b"/><circle cx="22" cy="19" r="1.2" fill="#1e293b"/><circle cx="29" cy="19" r="1.4" fill="#0f172a"/></svg>',
    tuna: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="21" cy="21" rx="12" ry="7" fill="#1e3a8a"/><path d="M10,22 Q21,28 32,21" fill="#e2e8f0"/><rect x="13" y="20" width="14" height="2" fill="#facc15"/><polygon points="18,14 22,7 24,14" fill="#1e3a8a"/><polygon points="5,13 11,21 5,29" fill="#facc15"/><circle cx="29" cy="19" r="1.5" fill="#ffffff"/></svg>',
    penguin: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="22" rx="9" ry="12" fill="#1e293b"/><ellipse cx="20" cy="24" rx="5.5" ry="9" fill="#f8fafc"/><circle cx="20" cy="11" r="6" fill="#1e293b"/><polygon points="24,10 31,12 24,14" fill="#f97316"/><ellipse cx="17" cy="12" rx="2" ry="3" fill="#fbbf24"/><ellipse cx="16" cy="34" rx="3" ry="1.8" fill="#f97316"/><ellipse cx="24" cy="34" rx="3" ry="1.8" fill="#f97316"/></svg>',
    leopard_seal: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8,28 C12,24 22,22 28,15 C30,12 33,12 34,15 C34,18 29,21 26,25 C22,30 14,31 8,28 Z" fill="#94a3b8"/><circle cx="19" cy="25" r="1.5" fill="#334155"/><circle cx="24" cy="22" r="1.5" fill="#334155"/><circle cx="27" cy="19" r="1.4" fill="#334155"/><circle cx="31" cy="14" r="1.3" fill="#0f172a"/></svg>',
    orca: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="21" cy="22" rx="13" ry="6.5" fill="#111827"/><path d="M13,26 Q23,29 31,23 L25,23 Z" fill="#ffffff"/><ellipse cx="29" cy="19" rx="3" ry="1.5" fill="#ffffff"/><polygon points="18,16 21,6 24,16" fill="#111827"/><polygon points="5,17 10,22 5,27" fill="#111827"/></svg>',
    kelp: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="34" rx="9" ry="3" fill="#52657a"/><path d="M15,34 C11,24 19,17 14,7" fill="none" stroke="#15803d" stroke-width="4" stroke-linecap="round"/><path d="M24,34 C29,23 21,16 26,7" fill="none" stroke="#10b981" stroke-width="4" stroke-linecap="round"/><circle cx="15" cy="23" r="2.6" fill="#a3e635"/><circle cx="24" cy="20" r="2.6" fill="#a3e635"/></svg>',
    sea_urchin: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="23" r="8" fill="#6b21a8"/><line x1="20" y1="6" x2="20" y2="16" stroke="#a855f7" stroke-width="3" stroke-linecap="round"/><line x1="8" y1="12" x2="15" y2="18" stroke="#a855f7" stroke-width="3" stroke-linecap="round"/><line x1="32" y1="12" x2="25" y2="18" stroke="#a855f7" stroke-width="3" stroke-linecap="round"/><line x1="5" y1="24" x2="13" y2="23" stroke="#a855f7" stroke-width="3" stroke-linecap="round"/><line x1="35" y1="24" x2="27" y2="23" stroke="#a855f7" stroke-width="3" stroke-linecap="round"/><circle cx="17.5" cy="22" r="1.8" fill="#ffffff"/><circle cx="22.5" cy="22" r="1.8" fill="#ffffff"/><circle cx="17.5" cy="22" r="0.9" fill="#0f172a"/><circle cx="22.5" cy="22" r="0.9" fill="#0f172a"/></svg>',
    sea_otter: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="25" rx="10" ry="8" fill="#854d0e"/><ellipse cx="20" cy="25" rx="6" ry="5.5" fill="#fde68a"/><circle cx="20" cy="14" r="6.5" fill="#fef3c7"/><circle cx="14" cy="10" r="2.2" fill="#854d0e"/><circle cx="26" cy="10" r="2.2" fill="#854d0e"/><ellipse cx="20" cy="26" rx="4" ry="3" fill="#fca5a5"/><circle cx="17.5" cy="13.5" r="1.3" fill="#0f172a"/><circle cx="22.5" cy="13.5" r="1.3" fill="#0f172a"/><ellipse cx="20" cy="15.8" rx="1.6" ry="1.1" fill="#f472b6"/></svg>',
    seaweed: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="33" rx="10" ry="3.2" fill="#52657a"/><path d="M13,33 C10,24 16,18 12,10" fill="none" stroke="#f43f5e" stroke-width="4" stroke-linecap="round"/><path d="M20,33 C23,22 18,16 21,7" fill="none" stroke="#0d9488" stroke-width="4" stroke-linecap="round"/><path d="M27,33 C30,24 24,18 28,11" fill="none" stroke="#22c55e" stroke-width="4" stroke-linecap="round"/></svg>',
    parrotfish: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="21" rx="11" ry="7" fill="#06b6d4"/><ellipse cx="23" cy="22" rx="6" ry="4" fill="#f472b6"/><polygon points="30,19 36,21 30,23" fill="#a3e635"/><polygon points="5,15 11,21 5,27" fill="#facc15"/><circle cx="26" cy="18" r="1.6" fill="#0f172a"/></svg>',
    moray_eel: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9,32 C10,22 25,24 22,16 C20,11 26,9 32,12" fill="none" stroke="#65a30d" stroke-width="6.5" stroke-linecap="round"/><path d="M22,12 C25,8 30,8 33,11" fill="none" stroke="#bef264" stroke-width="2.5" stroke-linecap="round"/><circle cx="29" cy="10.5" r="1.4" fill="#0f172a"/><polygon points="31,13 36,15 30,15" fill="#991b1b"/></svg>',
    reef_shark: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="21" cy="22" rx="12" ry="5.5" fill="#a89274"/><polygon points="18,17 22,8 24,17" fill="#a89274"/><polygon points="20,11 22,8 23.5,11" fill="#0f172a"/><polygon points="6,15 11,22 6,28" fill="#0f172a"/><circle cx="28" cy="20.5" r="1.4" fill="#0f172a"/></svg>',
    marine_snow: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#0f2d46"/><ellipse cx="20" cy="31" rx="10" ry="2.6" fill="#475569"/><polygon points="14,9 18,12 14,15 10,12" fill="#f8fafc"/><polygon points="26,11 30,14 26,17 22,14" fill="#bae6fd"/><polygon points="20,17 25,20 20,23 15,20" fill="#ffffff"/><polygon points="13,22 16,25 13,28 10,25" fill="#e0f2fe"/><polygon points="27,22 31,25 27,28 23,25" fill="#f8fafc"/></svg>',
    lanternfish: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="21" cy="20" rx="10" ry="6.5" fill="#1e1b4b"/><ellipse cx="23" cy="20" rx="7" ry="4" fill="#6366f1"/><circle cx="27" cy="18" r="3" fill="#67e8f9"/><circle cx="27.5" cy="18" r="1.4" fill="#0f172a"/><circle cx="16" cy="24" r="1.3" fill="#67e8f9"/><circle cx="20" cy="25" r="1.3" fill="#67e8f9"/><circle cx="24" cy="24" r="1.3" fill="#67e8f9"/><polygon points="6,15 12,20 6,25" fill="#6366f1"/></svg>',
    squid: '<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="20,6 27,21 13,21" fill="#f43f5e"/><polygon points="12,11 20,6 28,11 20,14" fill="#fda4af"/><line x1="15" y1="21" x2="12" y2="33" stroke="#f43f5e" stroke-width="2.4" stroke-linecap="round"/><line x1="19" y1="21" x2="18" y2="35" stroke="#fda4af" stroke-width="2.4" stroke-linecap="round"/><line x1="23" y1="21" x2="24" y2="35" stroke="#f43f5e" stroke-width="2.4" stroke-linecap="round"/><line x1="26" y1="21" x2="30" y2="33" stroke="#fda4af" stroke-width="2.4" stroke-linecap="round"/><circle cx="17" cy="19" r="1.5" fill="#ffffff"/><circle cx="23" cy="19" r="1.5" fill="#ffffff"/></svg>',
    sperm_whale: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="17" y="13" width="16" height="12" rx="4" fill="#475569"/><ellipse cx="16" cy="20" rx="8" ry="5.5" fill="#475569"/><rect x="20" y="23" width="12" height="3" rx="1.5" fill="#cbd5e1"/><polygon points="5,15 10,20 5,25" fill="#475569"/><circle cx="23" cy="19" r="1.4" fill="#ffffff"/></svg>',
    copepod: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="24" rx="7" ry="10" fill="#fb923c"/><path d="M16,16 C8,10 6,15 6,21" fill="none" stroke="#fed7aa" stroke-width="2.4" stroke-linecap="round"/><path d="M24,16 C32,10 34,15 34,21" fill="none" stroke="#fed7aa" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="17" r="2.2" fill="#ef4444"/><polygon points="18,33 22,33 20,38" fill="#fb923c"/></svg>',
    flying_fish: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="21" cy="22" rx="11" ry="4.5" fill="#1d4ed8"/><polygon points="12,18 28,11 24,22" fill="#7dd3fc"/><polygon points="12,24 28,31 24,22" fill="#38bdf8"/><polygon points="5,18 11,22 5,28" fill="#7dd3fc"/><circle cx="29" cy="21" r="1.4" fill="#ffffff"/></svg>',
    mahi_mahi: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10,21 C10,13 24,11 32,13 C34,17 34,24 30,27 C22,29 12,27 10,21 Z" fill="#22c55e"/><path d="M14,25 Q22,28 29,25" fill="none" stroke="#facc15" stroke-width="3" stroke-linecap="round"/><path d="M14,13 Q23,9 31,13" fill="none" stroke="#0ea5e9" stroke-width="3" stroke-linecap="round"/><polygon points="5,14 11,21 5,28" fill="#facc15"/><circle cx="29" cy="17" r="1.5" fill="#0f172a"/></svg>',
    marlin: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="18" cy="23" rx="10" ry="5" fill="#1d4ed8"/><polygon points="27,21 38,22.5 27,24" fill="#f8fafc"/><polygon points="16,18 19,8 25,18" fill="#2563eb"/><polygon points="4,16 9,23 4,30" fill="#2563eb"/><circle cx="25" cy="21.5" r="1.4" fill="#ffffff"/></svg>',

    shrew: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="17" cy="23" rx="9" ry="6.5" fill="#6b442a"/><polygon points="24,19 36,24 23,27" fill="#6b442a"/><circle cx="35.5" cy="24" r="1.8" fill="#f472b6"/><path d="M8,24 Q3,20 5,15" fill="none" stroke="#f472b6" stroke-width="2" stroke-linecap="round"/><circle cx="22" cy="18" r="2.5" fill="#6b442a"/><circle cx="26" cy="21.5" r="1.3" fill="#0f172a"/></svg>',
    garter_snake: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8,29 C8,21 20,21 22,26 C24,31 32,28 30,20 C28,13 21,15 21,11" fill="none" stroke="#282d20" stroke-width="5.8" stroke-linecap="round"/><path d="M8,29 C8,21 20,21 22,26 C24,31 32,28 30,20 C28,13 21,15 21,11" fill="none" stroke="#e5dc8a" stroke-width="1.8" stroke-linecap="round"/><circle cx="23" cy="11" r="4.0" fill="#282d20"/><circle cx="24.4" cy="10.2" r="1.1" fill="#d4a024"/></svg>',
    red_tailed_hawk: '<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="6,17 20,22 34,17 24,25 16,25" fill="#5c361a"/><polygon points="15,26 25,26 28,36 12,36" fill="#d9480f"/><ellipse cx="20" cy="21" rx="5.5" ry="7.5" fill="#fef3c7"/><circle cx="20" cy="12" r="4.5" fill="#5c361a"/><polygon points="18,12 24,14 19,16" fill="#f59e0b"/><circle cx="21" cy="11.5" r="1.2" fill="#0f172a"/></svg>',
    acacia_tree: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M19,35 L19,21 L12,16 M19,21 L27,16" fill="none" stroke="#784523" stroke-width="3.2" stroke-linecap="round"/><ellipse cx="20" cy="13" rx="14" ry="4.5" fill="#4d7c0f"/><ellipse cx="14" cy="15" rx="7" ry="2.8" fill="#65a30d"/><ellipse cx="26" cy="15" rx="7" ry="2.8" fill="#65a30d"/></svg>',
    giraffe: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="13" y="25" width="2.5" height="11" fill="#fbbf24"/><rect x="20" y="25" width="2.5" height="11" fill="#fbbf24"/><ellipse cx="17" cy="23" rx="7" ry="4.5" fill="#fbbf24"/><path d="M21,21 L26,9" stroke="#fbbf24" stroke-width="4.5" stroke-linecap="round"/><ellipse cx="27" cy="9.5" rx="4.5" ry="2.8" fill="#fbbf24"/><circle cx="15" cy="23" r="1.4" fill="#92400e"/><circle cx="19" cy="22" r="1.3" fill="#92400e"/><circle cx="23.5" cy="15" r="1.2" fill="#92400e"/><circle cx="27.5" cy="9" r="1.1" fill="#0f172a"/></svg>',
    lion: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="19" r="12" fill="#92400e"/><circle cx="20" cy="20" r="8" fill="#eab308"/><circle cx="15" cy="13" r="2.5" fill="#eab308"/><circle cx="25" cy="13" r="2.5" fill="#eab308"/><ellipse cx="20" cy="23" rx="4.5" ry="3" fill="#fef3c7"/><polygon points="18.5,21 21.5,21 20,23" fill="#f43f5e"/><circle cx="17" cy="18.5" r="1.3" fill="#0f172a"/><circle cx="23" cy="18.5" r="1.3" fill="#0f172a"/></svg>',
    hyena: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M11,26 L13,20 L24,16 L28,22 L11,26 Z" fill="#c4a484"/><rect x="12" y="25" width="3" height="9" fill="#c4a484"/><rect x="22" y="22" width="3.2" height="12" fill="#c4a484"/><circle cx="27" cy="14" r="5" fill="#c4a484"/><circle cx="25" cy="9" r="2.5" fill="#c4a484"/><circle cx="29" cy="9" r="2.5" fill="#c4a484"/><circle cx="17" cy="22" r="1.4" fill="#292524"/><circle cx="21" cy="20" r="1.4" fill="#292524"/><circle cx="29" cy="14" r="1.2" fill="#0f172a"/></svg>',
    wildflower_seeds: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="34" rx="11" ry="3" fill="#5c3e26"/><line x1="15" y1="33" x2="15" y2="16" stroke="#16a34a" stroke-width="2.4"/><circle cx="15" cy="14" r="5.5" fill="#f1f5f9" stroke="#cbd5e1" stroke-width="1.5"/><line x1="26" y1="33" x2="26" y2="19" stroke="#16a34a" stroke-width="2.4"/><circle cx="26" cy="17" r="4.5" fill="#a855f7"/><circle cx="26" cy="17" r="2" fill="#f59e0b"/><ellipse cx="20" cy="32" rx="3" ry="1.8" fill="#451a03"/></svg>',
    prairie_dog: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="25" rx="7" ry="10" fill="#d6ad74"/><ellipse cx="20" cy="26" rx="4.5" ry="7" fill="#fef3c7"/><circle cx="20" cy="13" r="6" fill="#d6ad74"/><circle cx="18" cy="12" r="1.3" fill="#0f172a"/><circle cx="22" cy="12" r="1.3" fill="#0f172a"/><circle cx="20" cy="14.5" r="1.2" fill="#57534e"/></svg>',
    black_footed_ferret: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M9,26 Q19,19 28,21" fill="none" stroke="#f5e6c8" stroke-width="7.5" stroke-linecap="round"/><rect x="12" y="25" width="3" height="8" rx="1.5" fill="#1e293b"/><rect x="23" y="24" width="3" height="9" rx="1.5" fill="#1e293b"/><circle cx="29" cy="16" r="5" fill="#f5e6c8"/><rect x="25" y="14" width="8" height="3" rx="1.5" fill="#1e293b"/><circle cx="28" cy="15.5" r="1" fill="#ffffff"/><circle cx="31.5" cy="15.5" r="1" fill="#ffffff"/></svg>',
    coyote: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="18" cy="24" rx="9" ry="5.5" fill="#a8a29e"/><rect x="12" y="27" width="2.8" height="8" fill="#b46e38"/><rect x="22" y="27" width="2.8" height="8" fill="#b46e38"/><circle cx="26" cy="16" r="5" fill="#a8a29e"/><polygon points="29,14 36,16 29,18" fill="#b46e38"/><polygon points="23,12 24,5 27,12" fill="#b46e38"/><circle cx="27" cy="15" r="1.2" fill="#0f172a"/></svg>',
    tall_grass: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M13,35 L11,10 M20,35 L20,7 M27,35 L29,12" fill="none" stroke="#2f853c" stroke-width="3" stroke-linecap="round"/><ellipse cx="11" cy="10" rx="2.6" ry="5" fill="#facc15"/><ellipse cx="20" cy="7" rx="2.8" ry="5.5" fill="#facc15"/><ellipse cx="29" cy="12" rx="2.6" ry="5" fill="#fef08a"/></svg>',
    bison: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="22" cy="20" r="10.5" fill="#451a03"/><ellipse cx="14" cy="23" rx="7" ry="6.5" fill="#78350f"/><rect x="11" y="27" width="3" height="8" fill="#78350f"/><rect x="21" y="27" width="3.5" height="8" fill="#451a03"/><path d="M25,13 Q29,9 32,12" fill="none" stroke="#fef3c7" stroke-width="2.6" stroke-linecap="round"/><circle cx="28" cy="19" r="1.3" fill="#ffffff"/></svg>',
    gray_wolf: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="18" cy="24" rx="10" ry="6" fill="#64748b"/><rect x="11" y="27" width="3" height="8" fill="#94a3b8"/><rect x="22" y="27" width="3" height="8" fill="#94a3b8"/><circle cx="26" cy="15" r="5.5" fill="#64748b"/><polygon points="29,14 37,16 29,19" fill="#e2e8f0"/><polygon points="23,11 25,5 28,11" fill="#64748b"/><circle cx="27.5" cy="14" r="1.3" fill="#facc15"/></svg>',
    clover: '<svg viewBox="0 0 40 40" aria-hidden="true"><line x1="20" y1="35" x2="20" y2="21" stroke="#16a34a" stroke-width="2.8" stroke-linecap="round"/><circle cx="15" cy="19" r="4.8" fill="#22c55e"/><circle cx="25" cy="19" r="4.8" fill="#22c55e"/><circle cx="20" cy="14" r="4.8" fill="#16a34a"/><circle cx="20" cy="23" r="4.2" fill="#ec4899"/></svg>',
    beetle: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="22" rx="9" ry="11" fill="#059669"/><line x1="20" y1="15" x2="20" y2="33" stroke="#022c22" stroke-width="2"/><circle cx="20" cy="12" r="4.5" fill="#064e3b"/><line x1="11" y1="17" x2="7" y2="14" stroke="#064e3b" stroke-width="2.2" stroke-linecap="round"/><line x1="29" y1="17" x2="33" y2="14" stroke="#064e3b" stroke-width="2.2" stroke-linecap="round"/><line x1="11" y1="24" x2="7" y2="25" stroke="#064e3b" stroke-width="2.2" stroke-linecap="round"/><line x1="29" y1="24" x2="33" y2="25" stroke="#064e3b" stroke-width="2.2" stroke-linecap="round"/><circle cx="18" cy="10.5" r="1.2" fill="#ffffff"/><circle cx="22" cy="10.5" r="1.2" fill="#ffffff"/></svg>',
    meadowlark: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="18" cy="23" rx="9" ry="7.5" fill="#8c5e3c"/><circle cx="22" cy="24" r="6" fill="#facc15"/><path d="M18,22 L22,26 L26,22" fill="none" stroke="#0f172a" stroke-width="2.4" stroke-linecap="round"/><circle cx="23" cy="13" r="5" fill="#8c5e3c"/><polygon points="27,12 34,14 27,16" fill="#d6d3d1"/><circle cx="24" cy="12.5" r="1.2" fill="#0f172a"/></svg>',
    prairie_falcon: '<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="6,18 20,23 34,18 23,28 17,28" fill="#7c5e46"/><ellipse cx="20" cy="22" rx="5.5" ry="8" fill="#fef3c7"/><circle cx="20" cy="12" r="4.5" fill="#c2a282"/><line x1="18" y1="13" x2="18" y2="16" stroke="#3f2414" stroke-width="1.6"/><polygon points="18,12 24,14 19,16" fill="#f59e0b"/><circle cx="21" cy="11.5" r="1.2" fill="#0f172a"/></svg>',
    jackrabbit: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="18" cy="26" rx="8.5" ry="6.5" fill="#c29b6e"/><circle cx="10" cy="26" r="3" fill="#f8fafc"/><circle cx="24" cy="19" r="4.8" fill="#c29b6e"/><ellipse cx="22" cy="10" rx="2.4" ry="7" fill="#c29b6e"/><ellipse cx="26.5" cy="10" rx="2.4" ry="7" fill="#c29b6e"/><circle cx="22" cy="5.5" r="2" fill="#111827"/><circle cx="26.5" cy="5.5" r="2" fill="#111827"/><circle cx="26" cy="18.5" r="1.2" fill="#0f172a"/></svg>',
    bobcat: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="17" cy="25" rx="8.5" ry="5.5" fill="#d97706"/><ellipse cx="8" cy="24" rx="3" ry="2.2" fill="#d97706"/><circle cx="25" cy="16" r="6" fill="#d97706"/><polygon points="20,12 21,5 24,11" fill="#d97706"/><polygon points="26,11 29,5 30,12" fill="#d97706"/><ellipse cx="25" cy="19" rx="4.5" ry="2.5" fill="#fef3c7"/><circle cx="23" cy="15.5" r="1.2" fill="#0f172a"/><circle cx="27" cy="15.5" r="1.2" fill="#0f172a"/></svg>',
    golden_eagle: '<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="5,18 20,23 35,18 24,29 16,29" fill="#28150b"/><ellipse cx="20" cy="22" rx="5.5" ry="8.5" fill="#3b2112"/><circle cx="20" cy="11.5" r="5" fill="#d97706"/><polygon points="18,12 25,14 19,16.5" fill="#facc15"/><circle cx="21" cy="11" r="1.2" fill="#0f172a"/></svg>',

    mosquito: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="17" cy="23" rx="6.5" ry="4" fill="#3f3f46"/><ellipse cx="24" cy="19" rx="3.5" ry="3.5" fill="#3f3f46"/><line x1="27" y1="20" x2="36" y2="25" stroke="#78350f" stroke-width="1.8" stroke-linecap="round"/><ellipse cx="19" cy="13" rx="6.5" ry="2.6" transform="rotate(-28 19 13)" fill="#bae6fd" opacity="0.85"/><path d="M13,26 L9,34 M18,26 L18,34 M22,25 L26,34" fill="none" stroke="#18181b" stroke-width="1.8" stroke-linecap="round"/><circle cx="25" cy="18.5" r="1.2" fill="#ffffff"/></svg>',
    water_snake: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8,29 C8,22 20,22 22,27 C24,31 32,28 30,20 C28,14 21,15 21,12" fill="none" stroke="#4d6b2a" stroke-width="5.8" stroke-linecap="round"/><path d="M13,24 L15,24 M25,28 L27,28 M28,18 L30,18" stroke="#b45309" stroke-width="3" stroke-linecap="round"/><circle cx="23" cy="11.5" r="4.2" fill="#4d6b2a"/><circle cx="24.5" cy="10.5" r="1.2" fill="#ffffff"/></svg>',
    alligator: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M5,26 Q11,22 18,23 L29,22 Q36,22 36,26 Q36,29 28,29 L11,29 Z" fill="#15803d"/><circle cx="24" cy="19" r="3.2" fill="#14532d"/><circle cx="24.5" cy="19" r="1.4" fill="#ffffff"/><polygon points="29,25 31,28 33,25 35,28" fill="#ffffff"/><rect x="14" y="28" width="3" height="5" fill="#14532d"/><rect x="23" y="28" width="3" height="5" fill="#14532d"/></svg>',
    cattails: '<svg viewBox="0 0 40 40" aria-hidden="true"><line x1="15" y1="35" x2="14" y2="11" stroke="#15803d" stroke-width="2.6"/><line x1="25" y1="35" x2="26" y2="9" stroke="#22c55e" stroke-width="2.6"/><rect x="11.5" y="13" width="5" height="11" rx="2.5" fill="#78350f"/><rect x="23.5" y="11" width="5" height="11" rx="2.5" fill="#78350f"/><path d="M10,35 Q12,24 19,20 M30,35 Q28,25 21,21" fill="none" stroke="#16a34a" stroke-width="2.6" stroke-linecap="round"/></svg>',
    snail: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="30" rx="12" ry="3.8" fill="#fde68a"/><circle cx="19" cy="21" r="8.5" fill="#b45309"/><circle cx="19" cy="21" r="4.5" fill="none" stroke="#fef3c7" stroke-width="2"/><line x1="28" y1="26" x2="31" y2="18" stroke="#fde68a" stroke-width="2" stroke-linecap="round"/><circle cx="31.5" cy="17.5" r="2" fill="#0f172a"/></svg>',
    crawfish: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="19" cy="24" rx="7" ry="10" fill="#b91c1c"/><path d="M13,18 L8,11 Q11,7 14,12 M25,18 L30,11 Q27,7 24,12" fill="none" stroke="#ef4444" stroke-width="4" stroke-linecap="round"/><line x1="12" y1="23" x2="7" y2="25" stroke="#7f1d1d" stroke-width="2"/><line x1="26" y1="23" x2="31" y2="25" stroke="#7f1d1d" stroke-width="2"/><circle cx="17" cy="16" r="1.4" fill="#ffffff"/><circle cx="21" cy="16" r="1.4" fill="#ffffff"/></svg>',
    duckweed: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="24" rx="14" ry="8" fill="#7dd3fc"/><circle cx="15" cy="22" r="4" fill="#4ade80"/><circle cx="24" cy="21" r="4.2" fill="#84cc16"/><circle cx="19" cy="26" r="3.8" fill="#22c55e"/><circle cx="26" cy="26" r="3.2" fill="#4ade80"/><circle cx="12" cy="26" r="3" fill="#84cc16"/></svg>',
    tadpole: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="25" cy="20" rx="8.5" ry="7" fill="#3f6212"/><path d="M17,20 Q10,16 5,21 Q10,25 17,21" fill="#a3e635"/><circle cx="28" cy="18" r="1.8" fill="#ffffff"/><circle cx="28.4" cy="18" r="0.9" fill="#0f172a"/></svg>',
    bluegill_fish: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="21" cy="21" rx="10" ry="9" fill="#2563eb"/><ellipse cx="23" cy="25" rx="6" ry="4.5" fill="#f97316"/><circle cx="23" cy="19.5" r="2.2" fill="#0f172a"/><polygon points="6,14 12,21 6,28" fill="#38bdf8"/><circle cx="27" cy="18" r="1.8" fill="#ffffff"/><circle cx="27.5" cy="18" r="0.9" fill="#0f172a"/></svg>',
    turtle: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10,25 A10,9 0 0 1 30,25 Z" fill="#365314"/><rect x="9" y="24" width="22" height="3.5" rx="1.5" fill="#d97706"/><circle cx="32" cy="22" r="4.2" fill="#22c55e"/><circle cx="33.2" cy="21" r="1.2" fill="#0f172a"/><rect x="13" y="27" width="4" height="5" rx="1.5" fill="#22c55e"/><rect x="23" y="27" width="4" height="5" rx="1.5" fill="#22c55e"/></svg>',
    swamp_grass: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="33" rx="10" ry="3.2" fill="#451a03"/><path d="M18,32 Q12,18 6,16 M20,32 Q20,16 19,8 M22,32 Q28,18 34,15" fill="none" stroke="#15803d" stroke-width="3.2" stroke-linecap="round"/></svg>',
    dragonfly_nymph: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="25" rx="5.5" ry="9" fill="#4d7c0f"/><circle cx="20" cy="14" r="5" fill="#365314"/><circle cx="16.5" cy="13" r="2.2" fill="#0f172a"/><circle cx="23.5" cy="13" r="2.2" fill="#0f172a"/><path d="M14,20 L8,16 M26,20 L32,16 M14,25 L8,26 M26,25 L32,26" stroke="#a16207" stroke-width="2.2" stroke-linecap="round"/></svg>',
    river_otter: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="18" cy="24" rx="11" ry="5.5" fill="#5c361a"/><ellipse cx="24" cy="25" rx="5.5" ry="3.5" fill="#e7cba9"/><circle cx="29" cy="18" r="5" fill="#5c361a"/><polygon points="6,24 12,22 10,27" fill="#5c361a"/><circle cx="30.5" cy="17" r="1.3" fill="#ffffff"/></svg>',
    dead_leaves: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="32" rx="12" ry="3.5" fill="#3e2723"/><ellipse cx="14" cy="26" rx="6.5" ry="3.5" transform="rotate(-24 14 26)" fill="#b45309"/><ellipse cx="26" cy="25" rx="6.5" ry="3.5" transform="rotate(22 26 25)" fill="#d97706"/><ellipse cx="20" cy="20" rx="6" ry="3.4" transform="rotate(8 20 20)" fill="#92400e"/></svg>',
    freshwater_shrimp: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M10,26 C12,15 24,13 31,19" fill="none" stroke="#34d399" stroke-width="5.5" stroke-linecap="round"/><polygon points="7,27 13,24 10,32" fill="#059669"/><line x1="30" y1="18" x2="36" y2="12" stroke="#0d9488" stroke-width="2" stroke-linecap="round"/><circle cx="28" cy="17" r="1.4" fill="#0f172a"/></svg>',
    catfish: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="21" cy="22" rx="12" ry="6" fill="#475569"/><ellipse cx="22" cy="25" rx="9" ry="3" fill="#e2e8f0"/><polygon points="5,16 11,22 5,28" fill="#334155"/><path d="M31,22 C35,20 37,24 35,28 M31,24 C34,27 32,31 28,31" fill="none" stroke="#cbd5e1" stroke-width="1.8" stroke-linecap="round"/><circle cx="28" cy="20" r="1.5" fill="#ffffff"/></svg>',
    pelican: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17" fill="#dbeafe"/><ellipse cx="16" cy="24" rx="7.5" ry="6" fill="#ffffff" stroke="#94a3b8" stroke-width="1"/><circle cx="20" cy="14" r="4.8" fill="#ffffff" stroke="#94a3b8" stroke-width="1"/><rect x="22" y="12.5" width="12.5" height="3" rx="1.4" fill="#eab308"/><path d="M22,15.2 Q28,23 34.5,15.2 Z" fill="#fb923c"/><circle cx="21" cy="13.5" r="1.2" fill="#0f172a"/></svg>',
    water_lilies: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="29" rx="14" ry="5" fill="#16a34a"/><polygon points="12,24 20,10 28,24" fill="#f472b6"/><polygon points="15,24 20,13 25,24" fill="#fbcfe8"/><circle cx="20" cy="20" r="2.6" fill="#facc15"/></svg>',
    marsh_rabbit: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="18" cy="26" rx="9" ry="7" fill="#784421"/><circle cx="26" cy="19" r="5.5" fill="#784421"/><ellipse cx="23" cy="12" rx="2.2" ry="4.5" fill="#784421"/><ellipse cx="27.5" cy="12" rx="2.2" ry="4.5" fill="#784421"/><circle cx="27.5" cy="18.5" r="1.3" fill="#ffffff"/></svg>',
    cottonmouth_snake: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8,29 C8,21 20,21 22,26 C24,31 32,28 30,20 C28,13 21,15 21,12" fill="none" stroke="#292524" stroke-width="6.5" stroke-linecap="round"/><circle cx="24" cy="12" r="5" fill="#292524"/><ellipse cx="28" cy="13" rx="3.2" ry="2.2" fill="#ffffff"/><circle cx="24" cy="10" r="1.3" fill="#facc15"/></svg>',

    oak_leaves: '<svg viewBox="0 0 40 40" aria-hidden="true"><line x1="17" y1="35" x2="21" y2="10" stroke="#6b4423" stroke-width="3" stroke-linecap="round"/><path d="M20,7 C24,7 26,11 24,13 C28,14 29,19 25,21 C28,24 26,29 21,28 L19,28 C14,29 12,24 15,21 C11,19 12,14 16,13 C14,11 16,7 20,7 Z" fill="#15803d"/><line x1="20" y1="10" x2="20" y2="27" stroke="#bef264" stroke-width="1.8" stroke-linecap="round"/><circle cx="27" cy="27" r="3.2" fill="#9a5b25"/><rect x="24" y="23.5" width="6" height="2.4" rx="1" fill="#5c3718"/></svg>',
    sparrow: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="18" cy="23" rx="9" ry="7" fill="#a67c52"/><ellipse cx="21" cy="25" rx="5.5" ry="4.5" fill="#f5eedc"/><polygon points="18,17 24,17 21,23" fill="#111827"/><circle cx="23" cy="13.5" r="5" fill="#7c2d12"/><ellipse cx="23" cy="14.5" rx="3.5" ry="2.6" fill="#f8fafc"/><polygon points="27,13 33,15 27,16.5" fill="#334155"/><circle cx="24" cy="13.5" r="1.2" fill="#0f172a"/></svg>',
    acorns: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="16" cy="25" rx="6.5" ry="8" fill="#b4692e"/><path d="M9.5,21 A6.5,5.5 0 0 1 22.5,21 Z" fill="#5c3618"/><rect x="14.8" y="13" width="2.4" height="3.5" fill="#5c3618"/><ellipse cx="26" cy="27" rx="5.5" ry="6.8" fill="#c87d3b"/><path d="M20.5,23 A5.5,4.8 0 0 1 31.5,23 Z" fill="#71421d"/></svg>',
    squirrel: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12,28 C6,22 7,9 15,8 C18,8 19,12 16,15" fill="none" stroke="#c2410c" stroke-width="6.5" stroke-linecap="round"/><ellipse cx="20" cy="26" rx="6.5" ry="8" fill="#c2410c"/><ellipse cx="22" cy="26" rx="4" ry="6" fill="#fef3c7"/><circle cx="22" cy="15" r="5.5" fill="#c2410c"/><polygon points="19,11 20,6 22,11" fill="#9a3412"/><polygon points="24,11 25,6 27,11" fill="#9a3412"/><circle cx="24" cy="14.5" r="1.3" fill="#0f172a"/><circle cx="27" cy="24" r="3" fill="#854d0e"/></svg>',
    weasel: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M8,28 C12,22 22,23 27,17" fill="none" stroke="#9a3412" stroke-width="6.5" stroke-linecap="round"/><path d="M14,26 Q22,25 27,19" fill="none" stroke="#f8fafc" stroke-width="2.6" stroke-linecap="round"/><circle cx="28" cy="15" r="4.8" fill="#9a3412"/><circle cx="25" cy="11" r="2" fill="#9a3412"/><circle cx="29.5" cy="14.5" r="1.2" fill="#0f172a"/><circle cx="32" cy="16" r="1.2" fill="#fb7185"/></svg>',
    red_fox: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="17" cy="25" rx="8.5" ry="5" fill="#ea580c"/><ellipse cx="10" cy="22" rx="5.5" ry="3.2" fill="#ea580c"/><circle cx="6" cy="21" r="3" fill="#f8fafc"/><rect x="12" y="28" width="2.6" height="7" fill="#111827"/><rect x="21" y="28" width="2.6" height="7" fill="#111827"/><circle cx="25" cy="16" r="5.5" fill="#ea580c"/><polygon points="21,12 22,5 25,11" fill="#111827"/><polygon points="26,11 29,5 30,12" fill="#111827"/><polygon points="27,15 35,17 27,19" fill="#f8fafc"/><circle cx="26.5" cy="15" r="1.2" fill="#0f172a"/></svg>',
    wolf: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="17" cy="24" rx="10" ry="6" fill="#64748b"/><ellipse cx="17" cy="21" rx="8" ry="3.5" fill="#334155"/><rect x="11" y="27" width="3" height="8" fill="#334155"/><rect x="21" y="27" width="3" height="8" fill="#334155"/><circle cx="26" cy="15" r="5.8" fill="#334155"/><polygon points="28,14 37,16 28,19" fill="#cbd5e1"/><polygon points="23,11 25,5 28,11" fill="#334155"/><circle cx="27.5" cy="14" r="1.5" fill="#f59e0b"/></svg>',
    wild_berries: '<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="23" r="11" fill="#15803d"/><circle cx="14" cy="25" r="8" fill="#14532d"/><circle cx="26" cy="24" r="8" fill="#22c55e"/><circle cx="14" cy="19" r="3.4" fill="#e11d48"/><circle cx="18" cy="17" r="3.4" fill="#e11d48"/><circle cx="25" cy="19" r="3.4" fill="#311042"/><circle cx="22" cy="24" r="3.4" fill="#e11d48"/><circle cx="17" cy="26" r="3" fill="#311042"/></svg>',
    field_mouse: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="19" cy="25" rx="9" ry="7.5" fill="#b88b58"/><circle cx="26" cy="19" r="5.2" fill="#b88b58"/><circle cx="21" cy="11" r="4.8" fill="#b88b58"/><circle cx="21" cy="11" r="3" fill="#f9a8d4"/><circle cx="28" cy="12" r="4.2" fill="#b88b58"/><circle cx="28" cy="12" r="2.6" fill="#f9a8d4"/><path d="M10,27 Q5,25 6,19" fill="none" stroke="#f472b6" stroke-width="2.2" stroke-linecap="round"/><circle cx="28" cy="18.5" r="1.2" fill="#0f172a"/><circle cx="31" cy="20" r="1.5" fill="#f472b6"/></svg>',
    barn_owl: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="24" rx="8.5" ry="10.5" fill="#d99b4e"/><ellipse cx="20" cy="25" rx="6" ry="8.5" fill="#fafaf9"/><circle cx="20" cy="13" r="6.8" fill="#d99b4e"/><path d="M14,12 C14,8 20,10 20,13 C20,10 26,8 26,12 C26,16 20,19 20,19 C20,19 14,16 14,12 Z" fill="#fafaf9"/><circle cx="17.5" cy="12.5" r="1.4" fill="#0f172a"/><circle cx="22.5" cy="12.5" r="1.4" fill="#0f172a"/><polygon points="19,14.5 21,14.5 20,17" fill="#fde68a"/></svg>',
    great_horned_owl: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="24" rx="10" ry="11" fill="#4a2c18"/><ellipse cx="20" cy="25" rx="7" ry="8.5" fill="#d6b58d"/><line x1="15" y1="23" x2="25" y2="23" stroke="#4a2c18" stroke-width="2"/><line x1="15" y1="27" x2="25" y2="27" stroke="#4a2c18" stroke-width="2"/><circle cx="20" cy="13" r="7" fill="#6e4326"/><polygon points="14,10 9,4 17,8" fill="#4a2c18"/><polygon points="26,10 31,4 23,8" fill="#4a2c18"/><circle cx="17.2" cy="13" r="2.2" fill="#facc15"/><circle cx="22.8" cy="13" r="2.2" fill="#facc15"/><circle cx="17.2" cy="13" r="1.1" fill="#0f172a"/><circle cx="22.8" cy="13" r="1.1" fill="#0f172a"/></svg>',
    fallen_leaves: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="31" rx="13" ry="4" fill="#3e2723"/><ellipse cx="14" cy="24" rx="6.5" ry="4" transform="rotate(-20 14 24)" fill="#c2410c"/><ellipse cx="26" cy="23" rx="6.5" ry="4" transform="rotate(24 26 23)" fill="#eab308"/><ellipse cx="20" cy="18" rx="6.2" ry="3.8" fill="#b91c1c"/></svg>',
    earthworm: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="32" rx="12" ry="4" fill="#3e2723"/><path d="M10,30 C10,20 18,16 20,23 C22,29 29,26 28,15" fill="none" stroke="#fb7185" stroke-width="5.5" stroke-linecap="round"/><circle cx="20" cy="22" r="3" fill="#fda4af"/><circle cx="29" cy="14.5" r="1.2" fill="#0f172a"/></svg>',
    robin: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="18" cy="23" rx="8.5" ry="8" fill="#334155"/><ellipse cx="22" cy="23" rx="5.5" ry="6" fill="#ea580c"/><circle cx="23" cy="13.5" r="5.2" fill="#1e293b"/><polygon points="27,13 35,14.5 27,16" fill="#fbbf24"/><circle cx="24" cy="13" r="1.3" fill="#ffffff"/><circle cx="24.2" cy="13" r="0.7" fill="#0f172a"/></svg>',
    coopers_hawk: '<svg viewBox="0 0 40 40" aria-hidden="true"><polygon points="6,17 20,22 34,17 23,28 17,28" fill="#475569"/><ellipse cx="20" cy="22" rx="5.5" ry="8.5" fill="#f8fafc"/><line x1="16" y1="20" x2="24" y2="20" stroke="#ea580c" stroke-width="2"/><line x1="16" y1="24" x2="24" y2="24" stroke="#ea580c" stroke-width="2"/><circle cx="20" cy="11.5" r="4.5" fill="#1e293b"/><polygon points="18,12 24,14 19,16" fill="#475569"/><circle cx="21" cy="11" r="1.3" fill="#dc2626"/></svg>',
    tree_bark_twigs: '<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="9" y="21" width="22" height="11" rx="3" fill="#5c361a"/><ellipse cx="11" cy="26.5" rx="3.2" ry="5.5" fill="#e7c697"/><line x1="18" y1="21" x2="14" y2="11" stroke="#6b4226" stroke-width="2.5" stroke-linecap="round"/><line x1="23" y1="21" x2="27" y2="10" stroke="#6b4226" stroke-width="2.5" stroke-linecap="round"/><circle cx="14" cy="10" r="3" fill="#84cc16"/><circle cx="27" cy="9" r="3" fill="#84cc16"/></svg>',
    deer: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="17" cy="24" rx="8.5" ry="5" fill="#b8763e"/><rect x="11" y="27" width="2.4" height="8" fill="#b8763e"/><rect x="21" y="27" width="2.4" height="8" fill="#b8763e"/><line x1="23" y1="21" x2="26" y2="14" stroke="#b8763e" stroke-width="4.5" stroke-linecap="round"/><circle cx="27" cy="14" r="4.2" fill="#b8763e"/><path d="M25,11 L23,4 M28,11 L31,4 M24,7 L21,6 M30,7 L33,6" stroke="#e7d3b0" stroke-width="2" stroke-linecap="round"/><circle cx="28" cy="13.5" r="1.2" fill="#0f172a"/><circle cx="9" cy="21" r="2.2" fill="#f8fafc"/></svg>',
    mountain_lion: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12,26 Q6,30 4,23" fill="none" stroke="#d49a58" stroke-width="3.2" stroke-linecap="round"/><circle cx="4" cy="22.5" r="2" fill="#271810"/><ellipse cx="18" cy="24" rx="9" ry="5.5" fill="#d49a58"/><rect x="12" y="27" width="3" height="8" fill="#d49a58"/><rect x="22" y="27" width="3" height="8" fill="#d49a58"/><circle cx="27" cy="16" r="5.5" fill="#d49a58"/><circle cx="23" cy="11" r="2.2" fill="#d49a58"/><circle cx="30" cy="11" r="2.2" fill="#d49a58"/><ellipse cx="27" cy="18.5" rx="3.2" ry="2" fill="#fef3c7"/><circle cx="25.5" cy="15.5" r="1.2" fill="#84cc16"/></svg>',
    flowering_plants: '<svg viewBox="0 0 40 40" aria-hidden="true"><line x1="15" y1="34" x2="14" y2="16" stroke="#16a34a" stroke-width="2.6"/><line x1="25" y1="34" x2="26" y2="14" stroke="#16a34a" stroke-width="2.6"/><circle cx="14" cy="15" r="6" fill="#ec4899"/><circle cx="14" cy="15" r="2.5" fill="#facc15"/><circle cx="26" cy="13" r="6.5" fill="#a855f7"/><circle cx="26" cy="13" r="2.6" fill="#facc15"/></svg>',
    moth: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="13" cy="22" rx="7.5" ry="9" transform="rotate(-18 13 22)" fill="#fde68a"/><ellipse cx="27" cy="22" rx="7.5" ry="9" transform="rotate(18 27 22)" fill="#fde68a"/><circle cx="12" cy="19" r="3" fill="#1d4ed8"/><circle cx="28" cy="19" r="3" fill="#1d4ed8"/><ellipse cx="20" cy="23" rx="3" ry="8.5" fill="#92400e"/><path d="M18,14 L14,8 M22,14 L26,8" stroke="#d97706" stroke-width="2.2" stroke-linecap="round"/></svg>',
    bat: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M4,18 Q12,11 17,18 L15,27 Q10,23 6,25 Z" fill="#1e1b4b"/><path d="M36,18 Q28,11 23,18 L25,27 Q30,23 34,25 Z" fill="#1e1b4b"/><ellipse cx="20" cy="22" rx="5.5" ry="7.5" fill="#312e81"/><polygon points="16,16 15,8 19,14" fill="#312e81"/><polygon points="24,16 25,8 21,14" fill="#312e81"/><circle cx="18" cy="18" r="1.4" fill="#fde047"/><circle cx="22" cy="18" r="1.4" fill="#fde047"/></svg>',
    owl: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="24" rx="9" ry="10.5" fill="#a16207"/><ellipse cx="20" cy="25" rx="6" ry="8" fill="#fef3c7"/><circle cx="20" cy="13" r="6.8" fill="#a16207"/><circle cx="17" cy="13" r="3" fill="#fffbeb"/><circle cx="23" cy="13" r="3" fill="#fffbeb"/><circle cx="17" cy="13" r="1.5" fill="#f97316"/><circle cx="23" cy="13" r="1.5" fill="#f97316"/><polygon points="19,14.5 21,14.5 20,17" fill="#eab308"/></svg>'
  };

  var MISSING_SVG = '<svg class="svg-missing-fallback" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="15" fill="#cbd5e1"/><path d="M15.5,15.5 C15.5,11.8 24.5,11.8 24.5,15.8 C24.5,18.4 20,19 20,22.2" fill="none" stroke="#475569" stroke-width="3.2" stroke-linecap="round"/><circle cx="20" cy="27.2" r="2" fill="#475569"/></svg>';

  var SOUND_ON_SVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#163623" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="#163623"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>';
  var SOUND_OFF_SVG = '<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="#9e2a2b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" fill="#9e2a2b"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>';
  var STAR_LIT_SVG = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><polygon points="24,4 29.8,16.6 43.6,18.2 33.4,27.7 36.1,41.4 24,34.6 11.9,41.4 14.6,27.7 4.4,18.2 18.2,16.6" fill="#e6a825" stroke="#b57708" stroke-width="3" stroke-linejoin="round"/></svg>';
  var STAR_EMPTY_SVG = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><polygon points="24,4 29.8,16.6 43.6,18.2 33.4,27.7 36.1,41.4 24,34.6 11.9,41.4 14.6,27.7 4.4,18.2 18.2,16.6" fill="none" stroke="#94a3b8" stroke-width="3.5" stroke-linejoin="round"/></svg>';
  var LOCK_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#64748b" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>';
  var WIN_STAR_SVG = '<svg width="46" height="46" viewBox="0 0 48 48" aria-hidden="true"><polygon points="24,4 29.8,16.6 43.6,18.2 33.4,27.7 36.1,41.4 24,34.6 11.9,41.4 14.6,27.7 4.4,18.2 18.2,16.6" fill="#e6a825" stroke="#b57708" stroke-width="2.5" stroke-linejoin="round"/></svg>';

  function shuffleArray(items) {
    var arr = items.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function shuffleNonSolvedCards(cards) {
    var shuffled = shuffleArray(cards);
    var alreadyOrdered = true;
    for (var i = 0; i < shuffled.length; i++) {
      if (shuffled[i].order !== i) {
        alreadyOrdered = false;
        break;
      }
    }
    if (alreadyOrdered && shuffled.length > 1) {
      var first = shuffled[0];
      shuffled[0] = shuffled[1];
      shuffled[1] = first;
    }
    return shuffled;
  }

  function initGame() {
    var doc = global.document;
    var canvas = doc.getElementById('scene-canvas');
    var platformLabelsHost = doc.getElementById('platform-labels');

    // Screen 1: Promo Diorama Home
    var homeScreen = doc.getElementById('home-screen');
    var homeLogo = doc.getElementById('home-logo');
    var homePlayBtn = doc.getElementById('home-play-btn');
    var homeMuteBtn = doc.getElementById('home-mute-btn');
    var homeNotesBtn = doc.getElementById('home-notes-btn');
    var homeTooltip = doc.getElementById('home-tooltip');
    var ttBiome = doc.getElementById('tt-biome');
    var ttIcon = doc.getElementById('tt-icon');
    var ttName = doc.getElementById('tt-name');
    var ttNote = doc.getElementById('tt-note');
    var notesModal = doc.getElementById('notes-modal');
    var notesCloseBtn = doc.getElementById('notes-close-btn');
    var notesModalTitle = doc.getElementById('notes-modal-title');
    var notesModalSub = doc.getElementById('notes-modal-sub');
    var notesList = doc.getElementById('notes-list');
    var notesTabs = doc.getElementById('notes-tabs');
    var waxSealBtns = doc.querySelectorAll ? doc.querySelectorAll('.wax-seal') : [];
    var leafWipeOverlay = doc.getElementById('leaf-wipe-overlay');

    // Screen 2: Biome Level Page (Glowing 3D Stepping Stones over Continuous Globe)
    var biomeLevelsScreen = doc.getElementById('biome-levels-screen');
    var biomeLevelsBackBtn = doc.getElementById('biome-levels-back-btn');
    var biomeLevelsMuteBtn = doc.getElementById('biome-levels-mute-btn');
    var biomeLevelsTitle = doc.getElementById('biome-levels-title');
    var biomeLevelsSummary = doc.getElementById('biome-levels-summary');
    var levelStoneBadges = doc.getElementById('level-stone-badges');
    var levelStoneCard = doc.getElementById('level-stone-card');
    var stoneLvPill = doc.getElementById('stone-lv-pill');
    var stoneStepsPill = doc.getElementById('stone-steps-pill');
    var stoneDetritusPill = doc.getElementById('stone-detritus-pill');
    var stoneStarBadge = doc.getElementById('stone-star-badge');
    var stoneCardClose = doc.getElementById('stone-card-close');
    var stoneLvTitle = doc.getElementById('stone-lv-title');
    var stoneLvChain = doc.getElementById('stone-lv-chain');
    var levelStartBtn = doc.getElementById('level-start-btn');

    // Screen 3: Active Game
    var topHud = doc.getElementById('top-hud');
    var backLevelsBtn = doc.getElementById('back-levels-btn');
    var hudTitle = doc.getElementById('hud-title');
    var resetViewBtn = doc.getElementById('reset-view-btn');
    var muteBtn = doc.getElementById('mute-btn');
    var feedbackPill = doc.getElementById('feedback-pill');
    var bottomDock = doc.getElementById('bottom-dock');
    var cardsTray = doc.getElementById('cards-tray');

    var whatIfChoosePanel = doc.getElementById('whatif-choose-panel');
    var wiChooseReplay = doc.getElementById('wi-choose-replay');
    var whatIfPredictPanel = doc.getElementById('whatif-predict-panel');
    var whatIfResultPanel = doc.getElementById('whatif-result-panel');
    var wiResultTitle = doc.getElementById('wi-result-title');
    var wiResultBody = doc.getElementById('wi-result-body');
    var wiTryAnother = doc.getElementById('wi-try-another');
    var wiResultReplay = doc.getElementById('wi-result-replay');
    var inspectCard = doc.getElementById('inspect-card');
    var inspectIcon = doc.getElementById('inspect-icon');
    var inspectName = doc.getElementById('inspect-name');
    var inspectSize = doc.getElementById('inspect-size');
    var inspectEats = doc.getElementById('inspect-eats');
    var inspectFact = doc.getElementById('inspect-fact');
    var inspectCloseBtn = doc.getElementById('inspect-close-btn');

    var winOverlay = doc.getElementById('win-overlay');
    var winEmblem = doc.getElementById('win-emblem');
    var winChainPill = doc.getElementById('win-chain-pill');
    var winDesc = doc.getElementById('win-desc');
    var winWhatIfBtn = doc.getElementById('win-whatif-btn');
    var winNextBtn = doc.getElementById('win-next-btn');
    var winReplayBtn = doc.getElementById('win-replay-btn');
    var winLevelsBtn = doc.getElementById('win-levels-btn');
    var errorOverlay = doc.getElementById('error-overlay');
    var errorMsg = doc.getElementById('error-msg');

    var SoundFX = global.SoundFX;
    var Progress = global.FoodChainProgress;
    var allBiomes = global.FoodChainConfig.getBiomeList();

    if (winEmblem) {
      winEmblem.innerHTML = WIN_STAR_SVG;
    }

    var page = 'home'; // home | biome_levels | game
    var phase = 'idle'; // build | energy | won | whatif_choose | whatif_predict | whatif_anim | whatif_result
    var activeBiomeId = 'grassland';
    var notesBiomeId = 'grassland';
    var activeLevelId = 'grassland_1';
    var levelData = global.FoodChainConfig.getBiomeLevel(activeBiomeId, activeLevelId);
    var cardById = {};
    var selectedCardId = null;
    var slotsPlaced = [null, null, null, null];
    var placedCount = 0;
    var cardButtons = {};
    var testedWhatIf = {};
    var activeWhatIfCardId = null;
    var inspectedSlotIdx = -1;
    var pendingTimers = [];
    var labelEls = [];
    var stoneBadgeEls = [];
    var currentStoneConfigs = [];
    var selectedStoneIdx = -1;
    var isTransitioning = false;
    var tooltipHideTimer = null;

    var HOME_BIOME_PALETTE = {
      ocean: { name: 'Ocean', accent: '#2a8f8c', glow: 'rgba(85, 184, 180, 0.36)' },
      pond: { name: 'Pond', accent: '#66943c', glow: 'rgba(131, 176, 93, 0.36)' },
      forest: { name: 'Forest', accent: '#b8732e', glow: 'rgba(201, 156, 73, 0.36)' },
      grassland: { name: 'Grassland', accent: '#bd8c2a', glow: 'rgba(205, 165, 73, 0.36)' }
    };

    var HOME_SPOTTER_NOTES = {
      phytoplankton: 'Microscopic sea drifters floating near sunlit ocean waves.',
      zooplankton: 'Tiny drifting ocean swimmers riding the upper sea currents.',
      sardine: 'Silver schooling fish shimmering in tight swirling ribbons.',
      tuna: 'Streamlined ocean swimmer built for fast, long journeys.',
      shark: 'Sleek ocean traveler gliding silently with keen water senses.',
      algae: 'Soft green water plants carpeting shallow sunlit pond banks.',
      mosquito: 'Tiny water wiggler breathing right at the quiet pond surface.',
      frog: 'Web-footed pond leaper with wide golden eyes and smooth skin.',
      water_snake: 'Graceful striped swimmer winding past calm reeds.',
      alligator: 'Armored wetland reptile basking softly along shallow water.',
      oak_leaves: 'Broad lobed forest leaves shading cool woodland paths.',
      caterpillar: 'Soft striped crawler inching steadily along mossy twigs.',
      sparrow: 'Lively brown songbird flitting briskly among tree branches.',
      snake: 'Silent forest glider flicking a tiny forked tongue.',
      hawk: 'Broad-winged forest raptor perching high on sunlit branches.',
      grass: 'Dense green meadow blades swaying steadily in the breeze.',
      grasshopper: 'Long-legged meadow jumper with strong folded hind wings.',
      shrew: 'Tiny velvety burrower with a pointed twitching nose.',
      garter_snake: 'Swift dark meadow snake marked with three bright yellow stripes.',
      red_tailed_hawk: 'High-soaring prairie hawk with warm rufous tail feathers.'
    };

    function checkReducedMotion() {
      if (scene3d && typeof scene3d.prefersReducedMotion === 'function') {
        return !!scene3d.prefersReducedMotion();
      }
      return Boolean(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }

    function positionTooltipAt(clientX, clientY) {
      if (!homeTooltip) return;
      var vw = global.innerWidth || 390;
      var vh = global.innerHeight || 844;
      var px = typeof clientX === 'number' && clientX > 0 ? clientX : vw * 0.5;
      var py = typeof clientY === 'number' && clientY > 0 ? clientY : vh * 0.42;
      homeTooltip.style.left = Math.round(Math.min(vw - 120, Math.max(120, px))) + 'px';
      homeTooltip.style.top = Math.round(Math.max(138, Math.min(vh - 175, py))) + 'px';
    }

    function hideHomeTooltip() {
      if (tooltipHideTimer) {
        global.clearTimeout(tooltipHideTimer);
        tooltipHideTimer = null;
      }
      if (homeTooltip) homeTooltip.classList.remove('visible');
    }

    function showHomeTooltip(speciesId, clientX, clientY, autoHideMs) {
      if (page !== 'home' || !homeTooltip || !speciesId) {
        hideHomeTooltip();
        return;
      }
      var info = (global.FOOD_CHAIN_SPECIES && global.FOOD_CHAIN_SPECIES[speciesId]) || null;
      if (!info) return;
      var pal = HOME_BIOME_PALETTE[activeBiomeId] || HOME_BIOME_PALETTE.ocean;
      if (ttBiome) ttBiome.textContent = pal.name + ' Visitor';
      if (ttIcon) ttIcon.innerHTML = CREATURE_SVGS[speciesId] || '';
      if (ttName) ttName.textContent = info.name;
      if (ttNote) ttNote.textContent = HOME_SPOTTER_NOTES[speciesId] || 'Explore this biome\'s levels to discover its role!';
      positionTooltipAt(clientX, clientY);
      homeTooltip.classList.add('visible');
      if (tooltipHideTimer) {
        global.clearTimeout(tooltipHideTimer);
        tooltipHideTimer = null;
      }
      if (autoHideMs && autoHideMs > 0) {
        tooltipHideTimer = global.setTimeout(hideHomeTooltip, autoHideMs);
      }
    }

    function handleHomeCreatureHover(speciesId, clientX, clientY) {
      if (page !== 'home') return;
      if (!speciesId) {
        if (!tooltipHideTimer) hideHomeTooltip();
        return;
      }
      showHomeTooltip(speciesId, clientX, clientY, 0);
    }

    function handleHomeCreatureTap(cardId, clientX, clientY) {
      if (page !== 'home') return;
      if (!cardId) {
        hideHomeTooltip();
        return;
      }
      showHomeTooltip(cardId, clientX, clientY, 3400);
      if (SoundFX) {
        SoundFX.unlock();
        var played = SoundFX.playAnimalSound && SoundFX.playAnimalSound(cardId);
        if (!played) {
          if (typeof SoundFX.playPromoNote === 'function') SoundFX.playPromoNote(440, 0.22, 'triangle', 0.08);
          else SoundFX.playTap();
        }
      }
    }

    function renderFieldNotes(biomeId) {
      var targetBiome = HOME_BIOME_PALETTE[biomeId] ? biomeId : activeBiomeId;
      notesBiomeId = targetBiome;
      var pal = HOME_BIOME_PALETTE[targetBiome] || HOME_BIOME_PALETTE.ocean;
      if (notesModalTitle) notesModalTitle.textContent = pal.name + ' Field Notes';

      var list = (Progress && typeof Progress.getBiomeDiscoveryList === 'function')
        ? Progress.getBiomeDiscoveryList(targetBiome)
        : [];
      var discoveredCount = 0;
      for (var d = 0; d < list.length; d++) {
        if (list[d].discovered) discoveredCount++;
      }
      var earnedStars = Progress ? Progress.getBiomeCompletedCount(targetBiome) : 0;
      var totalStars = Progress ? Progress.getBiomeTotalCount(targetBiome) : 7;
      if (notesModalSub) {
        notesModalSub.textContent = 'Discovered ' + discoveredCount + ' / ' + list.length + ' living things • ' + earnedStars + ' / ' + totalStars + ' Stars';
      }

      if (notesTabs && notesTabs.querySelectorAll) {
        var tabBtns = notesTabs.querySelectorAll('.notes-tab');
        for (var tb = 0; tb < tabBtns.length; tb++) {
          tabBtns[tb].classList.toggle('active', tabBtns[tb].getAttribute('data-notes-biome') === targetBiome);
        }
      }

      if (!notesList) return;
      notesList.innerHTML = '';
      for (var i = 0; i < list.length; i++) {
        var sp = list[i];
        var item = doc.createElement('div');
        item.className = 'chain-item' + (sp.discovered ? '' : ' is-locked');

        var iconBox = doc.createElement('div');
        iconBox.className = 'chain-icon-box';
        if (sp.discovered && CREATURE_SVGS[sp.id]) {
          iconBox.innerHTML = CREATURE_SVGS[sp.id];
          iconBox.style.background = sp.tintCss || '#f8f3e4';
        } else {
          iconBox.textContent = '?';
        }

        var txt = doc.createElement('div');
        txt.className = 'chain-text';
        var titleEl = doc.createElement('strong');
        var subEl = doc.createElement('span');
        if (sp.discovered) {
          titleEl.textContent = sp.name;
          subEl.textContent = 'Eats: ' + (sp.eats || 'sunlight') + ' — ' + (sp.fact || '');
        } else {
          titleEl.textContent = 'Undiscovered Living Thing';
          subEl.textContent = 'Place it in ' + pal.name + ' levels to record it in your notes!';
        }
        txt.appendChild(titleEl);
        txt.appendChild(subEl);
        item.appendChild(iconBox);
        item.appendChild(txt);
        notesList.appendChild(item);
      }
    }

    function openFieldNotes(biomeId) {
      renderFieldNotes(biomeId || activeBiomeId);
      if (notesModal) notesModal.classList.remove('hidden');
      if (SoundFX) {
        SoundFX.unlock();
        if (typeof SoundFX.playPromoNote === 'function') SoundFX.playPromoNote(520, 0.10, 'triangle', 0.07);
        else SoundFX.playTap();
      }
    }

    function closeFieldNotes() {
      if (notesModal) notesModal.classList.add('hidden');
    }

    function selectHomeBiome(biomeId, withChime) {
      var target = HOME_BIOME_PALETTE[biomeId] ? biomeId : 'grassland';
      activeBiomeId = target;
      var pal = HOME_BIOME_PALETTE[target];
      if (doc.documentElement && doc.documentElement.style && doc.documentElement.style.setProperty) {
        doc.documentElement.style.setProperty('--accent', pal.accent);
        doc.documentElement.style.setProperty('--glow', pal.glow);
      }
      if (waxSealBtns && waxSealBtns.length) {
        for (var i = 0; i < waxSealBtns.length; i++) {
          waxSealBtns[i].classList.toggle('active', waxSealBtns[i].getAttribute('data-biome') === target);
        }
      }
      hideHomeTooltip();
      if (scene3d && typeof scene3d.setHomeBiome === 'function') {
        scene3d.setHomeBiome(target);
      }
      if (withChime && SoundFX) {
        SoundFX.unlock();
        if (typeof SoundFX.playPromoNote === 'function') SoundFX.playPromoNote(392, 0.16, 'triangle', 0.07);
        else SoundFX.playTap();
      }
    }

    function initLeafWipeOverlay() {
      if (!leafWipeOverlay) return;
      leafWipeOverlay.innerHTML = '';
      var veil = doc.createElement('div');
      veil.className = 'leaf-wipe-veil';
      leafWipeOverlay.appendChild(veil);

      var leafColors = ['#22c55e', '#4ade80', '#84cc16', '#facc15', '#16a34a', '#fb923c'];
      var leafSpecs = [];
      var rows = 4;
      var cols = 6;
      for (var r = 0; r < rows; r++) {
        for (var c = 0; c < cols; c++) {
          var idx = r * cols + c;
          var fromLeft = idx % 2 === 0;
          leafSpecs.push({
            top: Math.round((r + 0.5) * (100 / rows) + (((idx * 17) % 13) - 6) * 1.4) + '%',
            left: Math.round((c + 0.5) * (100 / cols) + ((r % 2 === 0 ? -1 : 1) * 5)) + '%',
            sz: (185 + ((idx * 37) % 90)) + 'px',
            sx: (fromLeft ? '-115vw' : '115vw'),
            sy: (((idx % 5) - 2) * 14) + 'vh',
            ex: (fromLeft ? '115vw' : '-115vw'),
            ey: (((2 - (idx % 5)) * 12)) + 'vh',
            rs: (fromLeft ? '-55deg' : '55deg'),
            rm: (((idx * 53) % 180) - 90) + 'deg',
            re: (fromLeft ? '75deg' : '-75deg'),
            delay: (c % 3) + (r % 2),
            color: leafColors[idx % leafColors.length]
          });
        }
      }
      for (var l = 0; l < leafSpecs.length; l++) {
        var sp = leafSpecs[l];
        var item = doc.createElement('div');
        item.className = 'wipe-leaf';
        item.style.setProperty('--top', sp.top);
        item.style.setProperty('--left', sp.left);
        item.style.setProperty('--sz', sp.sz);
        item.style.setProperty('--start-x', sp.sx);
        item.style.setProperty('--start-y', sp.sy);
        item.style.setProperty('--end-x', sp.ex);
        item.style.setProperty('--end-y', sp.ey);
        item.style.setProperty('--rot-start', sp.rs);
        item.style.setProperty('--rot-mid', sp.rm);
        item.style.setProperty('--rot-end', sp.re);
        item.style.setProperty('--d', String(sp.delay));
        item.innerHTML = '<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true"><path d="M10,54 C10,24 30,8 56,8 C56,34 40,54 10,54 Z" fill="' + sp.color + '" stroke="#14532d" stroke-width="2.5" stroke-linejoin="round"/><path d="M11,53 C24,39 39,24 54,10" fill="none" stroke="#fef9c3" stroke-width="2.4" stroke-linecap="round"/></svg>';
        leafWipeOverlay.appendChild(item);
      }
    }

    initLeafWipeOverlay();

    if (platformLabelsHost) {
      platformLabelsHost.innerHTML = '';
      for (var lb = 0; lb < 5; lb++) {
        (function (slotIndex) {
          var tag = doc.createElement('button');
          tag.type = 'button';
          tag.className = 'platform-tag';
          tag.addEventListener('click', function () {
            handleCanvasTapSlot(slotIndex);
          });
          platformLabelsHost.appendChild(tag);
          labelEls.push(tag);
        })(lb);
      }
    }

    function updatePlatformLabels(projected) {
      if (!platformLabelsHost || !projected || labelEls.length === 0) {
        return;
      }
      // Show labels ONLY during active gameplay (never on Home, Levels, or behind Win overlay)
      var showTags = page === 'game' && phase !== 'won';
      platformLabelsHost.classList.toggle('hidden', !showTags);
      if (!showTags) {
        return;
      }

      var vw = global.innerWidth || 390;
      var vh = global.innerHeight || 844;
      var isFiveMobile = vw <= 540 && projected.length >= 5;
      for (var eHide = projected.length; eHide < labelEls.length; eHide++) {
        labelEls[eHide].classList.add('hidden');
      }
      for (var k = 0; k < projected.length && k < labelEls.length; k++) {
        var info = projected[k];
        var el = labelEls[k];
        if (!info.visible) {
          el.classList.add('hidden');
          continue;
        }
        el.classList.remove('hidden');

        var placedId = slotsPlaced[info.index];
        var placedCard = placedId ? cardById[placedId] : null;
        if (phase === 'whatif_choose' && placedCard) {
          if (testedWhatIf[placedId]) {
            el.textContent = placedCard.name + ' (Done)';
            el.className = 'platform-tag is-tested';
          } else {
            el.textContent = placedCard.name + ' (Test)';
            el.className = 'platform-tag is-whatif';
          }
        } else if ((phase === 'whatif_predict' || phase === 'whatif_anim' || phase === 'whatif_result') && placedCard) {
          if (placedId === activeWhatIfCardId) {
            el.textContent = placedCard.name + ' (Removed)';
            el.className = 'platform-tag is-removed';
          } else {
            el.textContent = (info.index + 1) + ' ' + placedCard.name;
            el.className = 'platform-tag is-done';
          }
        } else if (placedCard) {
          el.textContent = (info.index + 1) + ' ' + placedCard.name;
          el.className = 'platform-tag is-done';
        } else if (info.index === 0) {
          el.textContent = '1 - ' + levelData.biome.firstSlotHint;
          el.className = 'platform-tag is-hint';
        } else {
          el.textContent = String(info.index + 1);
          el.className = 'platform-tag';
        }

        var padX = el.textContent.length > 14 ? (isFiveMobile ? 74 : 82) : (isFiveMobile ? 36 : 42);
        var clampedX = Math.max(padX, Math.min(vw - padX, info.x));
        var bottomSafe = isFiveMobile ? 136 : 150;
        var clampedY = Math.max(104, Math.min(vh - bottomSafe, info.y));
        el.style.left = Math.round(clampedX) + 'px';
        el.style.top = Math.round(clampedY) + 'px';
      }
    }

    var scene3d;
    try {
      scene3d = new global.FoodChainScene3D(canvas, {
        mode: 'game',
        biomeId: activeBiomeId,
        onPlatformTap: handleCanvasTapSlot,
        onHomeCreatureTap: handleHomeCreatureTap,
        onHomeCreatureHover: handleHomeCreatureHover,
        onLevelStoneTap: handleLevelStoneTap,
        onLevelStonesUpdate: updateLevelStoneBadges,
        onLabelsUpdate: updatePlatformLabels
      });
      scene3d.init();
    } catch (err) {
      if (errorMsg) {
        errorMsg.textContent = err && err.message ? err.message : 'Unable to initialize 3D WebGL scene.';
      }
      if (errorOverlay) {
        errorOverlay.classList.remove('hidden');
      }
      return null;
    }

    function addTimer(fn, ms) {
      var id = global.setTimeout(function () {
        var idx = pendingTimers.indexOf(id);
        if (idx !== -1) pendingTimers.splice(idx, 1);
        fn();
      }, ms);
      pendingTimers.push(id);
      return id;
    }

    function clearAllTimers() {
      for (var t = 0; t < pendingTimers.length; t++) {
        global.clearTimeout(pendingTimers[t]);
      }
      pendingTimers = [];
    }

    function syncAllMuteButtons() {
      if (!SoundFX) return;
      var muted = SoundFX.isMuted();
      var btns = [homeMuteBtn, biomeLevelsMuteBtn, muteBtn];
      for (var i = 0; i < btns.length; i++) {
        var b = btns[i];
        if (!b) continue;
        b.innerHTML = muted ? SOUND_OFF_SVG : SOUND_ON_SVG;
        b.setAttribute('aria-pressed', muted ? 'true' : 'false');
        b.setAttribute('aria-label', muted ? 'Sound muted, click to unmute' : 'Sound on, click to mute');
        b.classList.toggle('is-muted', muted);
      }
    }

    function bindMuteButton(btn) {
      if (!btn) return;
      btn.addEventListener('click', function () {
        if (!SoundFX) return;
        SoundFX.unlock();
        SoundFX.toggleMute();
        syncAllMuteButtons();
        if (!SoundFX.isMuted()) SoundFX.playTap();
      });
    }

    function setFeedback(text, kind) {
      if (!feedbackPill) return;
      feedbackPill.textContent = text;
      feedbackPill.className = 'feedback-pill is-' + (kind || 'info');
    }

    function hideAllDockPanels() {
      cardsTray.classList.add('hidden');
      whatIfChoosePanel.classList.add('hidden');
      whatIfPredictPanel.classList.add('hidden');
      whatIfResultPanel.classList.add('hidden');
      if (inspectCard) inspectCard.classList.add('hidden');
      inspectedSlotIdx = -1;
      if (scene3d && typeof scene3d.clearInspectFocus === 'function') {
        scene3d.clearInspectFocus();
      }
    }

    function closePlacedInspect(restoreTray) {
      if (inspectedSlotIdx === -1 && (!inspectCard || inspectCard.classList.contains('hidden'))) {
        return;
      }
      inspectedSlotIdx = -1;
      if (inspectCard) inspectCard.classList.add('hidden');
      if (scene3d && typeof scene3d.clearInspectFocus === 'function') {
        scene3d.clearInspectFocus();
      }
      if (restoreTray && page === 'game' && phase === 'build' && cardsTray) {
        cardsTray.classList.remove('hidden');
      }
    }

    function openPlacedInspect(slotIndex) {
      var placedId = slotsPlaced[slotIndex];
      var placedCard = placedId ? cardById[placedId] : null;
      if (!placedCard || !inspectCard) return;

      if (inspectedSlotIdx === slotIndex && !inspectCard.classList.contains('hidden')) {
        closePlacedInspect(true);
        return;
      }

      inspectedSlotIdx = slotIndex;
      selectedCardId = null;
      if (scene3d && typeof scene3d.setSelectedMode === 'function') {
        scene3d.setSelectedMode(false);
      }
      for (var cid in cardButtons) {
        if (Object.prototype.hasOwnProperty.call(cardButtons, cid) && cardButtons[cid]) {
          cardButtons[cid].classList.remove('is-selected', 'is-wrong');
        }
      }

      var sizeInfo = (global.FoodChainConfig && typeof global.FoodChainConfig.getSpeciesSizeInfo === 'function')
        ? global.FoodChainConfig.getSpeciesSizeInfo(placedId)
        : null;

      if (inspectIcon) inspectIcon.innerHTML = CREATURE_SVGS[placedId] || '';
      if (inspectName) inspectName.textContent = placedCard.name;
      if (inspectSize) {
        inspectSize.textContent = sizeInfo ? sizeInfo.label : 'Medium (90%)';
      }
      if (inspectEats) inspectEats.textContent = placedCard.eats || 'Makes its own food using sunlight.';
      if (inspectFact) inspectFact.textContent = placedCard.fact || '';

      if (cardsTray) cardsTray.classList.add('hidden');
      inspectCard.classList.remove('hidden');
      setFeedback('Inspecting ' + placedCard.name + ' (tap Done to return)', 'info');

      if (SoundFX) {
        if (typeof SoundFX.unlock === 'function') SoundFX.unlock();
        if (typeof SoundFX.playAnimalSound === 'function') SoundFX.playAnimalSound(placedId);
      }
      if (scene3d && typeof scene3d.focusOnSlot === 'function') {
        scene3d.focusOnSlot(slotIndex, sizeInfo ? sizeInfo.size : 1.25);
      }
    }

    function showHomeScreen() {
      clearAllTimers();
      isTransitioning = false;
      if (leafWipeOverlay) {
        leafWipeOverlay.classList.add('hidden');
        leafWipeOverlay.classList.remove('is-covering', 'is-revealing');
      }
      page = 'home';
      phase = 'idle';
      selectedStoneIdx = -1;

      if (platformLabelsHost) platformLabelsHost.classList.add('hidden');
      winOverlay.classList.add('hidden');
      if (biomeLevelsScreen) {
        biomeLevelsScreen.classList.add('hidden');
        biomeLevelsScreen.classList.remove('is-fading');
      }
      if (levelStoneCard) levelStoneCard.classList.add('hidden');
      topHud.classList.add('hidden');
      bottomDock.classList.add('hidden');
      homeScreen.classList.remove('hidden', 'is-fading');

      closeFieldNotes();
      hideHomeTooltip();
      scene3d.setHomeShowcaseMode(true);
      if (typeof scene3d.exitBiomeLevelsToHome === 'function') {
        scene3d.exitBiomeLevelsToHome(true);
      }
      selectHomeBiome(activeBiomeId, false);
      if (SoundFX && SoundFX.setWaterAmbience) SoundFX.setWaterAmbience(false);
    }

    function buildBiomeStoneConfigs(biomeId) {
      var biome = allBiomes[0];
      for (var b = 0; b < allBiomes.length; b++) {
        if (allBiomes[b].id === biomeId) {
          biome = allBiomes[b];
          break;
        }
      }
      var list = [];
      var frontierAssigned = false;
      for (var i = 0; i < biome.levels.length; i++) {
        var lv = biome.levels[i];
        var completed = Progress ? Progress.isLevelCompleted(biome.id, lv.id) : false;
        var unlocked = Progress ? Progress.isLevelUnlocked(biome.id, i) : i === 0;
        var lvInfo = global.FoodChainConfig.getBiomeLevel(biome.id, lv.id);
        var stepLen = lvInfo.cards.length;
        var isFrontier = unlocked && !completed && !frontierAssigned;
        if (isFrontier) frontierAssigned = true;

        var chainText;
        if (completed) {
          var solvedNames = [];
          for (var s = 0; s < lvInfo.cards.length; s++) solvedNames.push(lvInfo.cards[s].name);
          chainText = solvedNames.join(' -> ');
        } else if (unlocked) {
          var qMarks = [];
          for (var q = 0; q < stepLen; q++) qMarks.push('?');
          chainText = qMarks.join(' -> ');
        } else {
          chainText = 'Finish Lv ' + (lv.number - 1) + ' to unlock';
        }

        list.push({
          index: i,
          id: lv.id,
          number: lv.number,
          title: lv.title,
          steps: stepLen,
          isDetritus: !!lvInfo.biome.isDetritus,
          completed: completed,
          unlocked: unlocked,
          isFrontier: isFrontier,
          chainText: chainText
        });
      }
      return { biome: biome, configs: list };
    }

    function closeStoneCard() {
      selectedStoneIdx = -1;
      if (levelStoneCard) levelStoneCard.classList.add('hidden');
      if (scene3d && typeof scene3d.updateLevelStones === 'function') {
        scene3d.updateLevelStones(currentStoneConfigs, -1);
      }
      for (var i = 0; i < stoneBadgeEls.length; i++) {
        stoneBadgeEls[i].classList.remove('is-selected');
      }
      if (scene3d && typeof scene3d.getProjectedLevelStones === 'function') {
        updateLevelStoneBadges(scene3d.getProjectedLevelStones());
      }
    }

    function openStoneCard(stoneIdx) {
      var cfg = currentStoneConfigs[stoneIdx];
      if (!cfg) return;
      selectedStoneIdx = stoneIdx;
      if (scene3d && typeof scene3d.updateLevelStones === 'function') {
        scene3d.updateLevelStones(currentStoneConfigs, stoneIdx);
      }
      for (var i = 0; i < stoneBadgeEls.length; i++) {
        stoneBadgeEls[i].classList.toggle('is-selected', i === stoneIdx);
      }

      if (stoneLvPill) stoneLvPill.textContent = 'Lv ' + cfg.number;
      if (stoneStepsPill) stoneStepsPill.textContent = cfg.steps + ' Steps';
      if (stoneDetritusPill) stoneDetritusPill.classList.toggle('hidden', !cfg.isDetritus);
      if (stoneStarBadge) {
        stoneStarBadge.innerHTML = cfg.completed ? STAR_LIT_SVG : (cfg.unlocked ? STAR_EMPTY_SVG : LOCK_SVG);
        stoneStarBadge.className = 'level-star' + (cfg.completed ? ' is-completed' : '');
      }
      if (stoneLvTitle) stoneLvTitle.textContent = cfg.title;
      if (stoneLvChain) {
        stoneLvChain.textContent = cfg.chainText;
        stoneLvChain.className = 'level-tile-chain' + (cfg.completed ? '' : ' is-mystery');
      }
      if (levelStartBtn) {
        levelStartBtn.disabled = !cfg.unlocked;
        levelStartBtn.textContent = cfg.unlocked ? 'Start' : 'Locked';
      }
      if (levelStoneCard) levelStoneCard.classList.remove('hidden');
      if (scene3d && typeof scene3d.getProjectedLevelStones === 'function') {
        updateLevelStoneBadges(scene3d.getProjectedLevelStones());
      }
    }

    function handleLevelStoneTap(stoneIdx) {
      if (page !== 'biome_levels') return;
      var cfg = currentStoneConfigs[stoneIdx];
      if (!cfg) return;
      if (SoundFX) {
        SoundFX.unlock();
        if (cfg.unlocked) {
          if (typeof SoundFX.playPromoNote === 'function') SoundFX.playPromoNote(440 + stoneIdx * 42, 0.14, 'triangle', 0.08);
          else SoundFX.playTap();
        } else {
          SoundFX.playWrong();
        }
      }
      openStoneCard(stoneIdx);
    }

    function updateLevelStoneBadges(projected) {
      if (!levelStoneBadges) return;
      var showBadges = page === 'biome_levels' && biomeLevelsScreen && !biomeLevelsScreen.classList.contains('hidden');
      levelStoneBadges.classList.toggle('hidden', !showBadges);
      if (!showBadges || !projected || stoneBadgeEls.length === 0) return;

      var vw = global.innerWidth || 390;
      var vh = global.innerHeight || 844;
      var isShortLandscape = vh <= 500 && vw > vh;
      var cardOpen = levelStoneCard && !levelStoneCard.classList.contains('hidden');
      var padX = 28;
      var minY = isShortLandscape ? 58 : 96;
      var maxY = vh - (cardOpen ? (isShortLandscape ? 102 : 168) : 34);

      for (var i = 0; i < stoneBadgeEls.length; i++) {
        var el = stoneBadgeEls[i];
        var info = projected[i];
        if (!info || !info.visible) {
          el.classList.add('hidden');
          continue;
        }
        el.classList.remove('hidden');
        el.classList.toggle('is-selected', i === selectedStoneIdx);
        var cx = Math.max(padX, Math.min(vw - padX, info.x));
        var cy = Math.max(minY, Math.min(maxY, info.y));
        el.style.left = Math.round(cx) + 'px';
        el.style.top = Math.round(cy) + 'px';
      }
    }

    function renderBiomeLevelHeaderAndBadges(biomeId) {
      var built = buildBiomeStoneConfigs(biomeId);
      var biome = built.biome;
      currentStoneConfigs = built.configs;

      if (biomeLevelsTitle) {
        biomeLevelsTitle.textContent = biome.name + ' Levels';
      }
      var earned = Progress ? Progress.getBiomeCompletedCount(biome.id) : 0;
      var total = biome.levels.length;
      if (biomeLevelsSummary) {
        biomeLevelsSummary.textContent = 'Stars earned: ' + earned + ' / ' + total + ' • Tap a stepping stone';
      }

      if (!levelStoneBadges) return;
      levelStoneBadges.innerHTML = '';
      stoneBadgeEls = [];

      for (var i = 0; i < currentStoneConfigs.length; i++) {
        (function (cfg, idx) {
          var btn = doc.createElement('button');
          btn.type = 'button';
          btn.className = 'level-stone-btn'
            + (cfg.completed ? ' is-completed' : (cfg.unlocked ? ' is-unlocked' : ' is-locked'))
            + (cfg.isFrontier ? ' is-frontier' : '');
          btn.setAttribute('data-level-id', cfg.id);
          btn.setAttribute('data-level-index', String(idx));
          btn.setAttribute('data-biome-id', biome.id);
          btn.setAttribute('aria-label', 'Level ' + cfg.number + ': ' + cfg.title + (cfg.unlocked ? '' : ' (Locked)'));

          var numSpan = doc.createElement('span');
          numSpan.className = 'stone-badge-num';
          numSpan.textContent = String(cfg.number);

          var icoSpan = doc.createElement('span');
          icoSpan.className = 'stone-badge-ico';
          icoSpan.innerHTML = cfg.completed ? STAR_LIT_SVG : (cfg.unlocked ? STAR_EMPTY_SVG : LOCK_SVG);

          btn.appendChild(numSpan);
          btn.appendChild(icoSpan);

          btn.addEventListener('click', function () {
            handleLevelStoneTap(idx);
          });

          levelStoneBadges.appendChild(btn);
          stoneBadgeEls.push(btn);
        })(currentStoneConfigs[i], i);
      }
    }

    function showBiomeLevelsScreen(biomeId, immediate) {
      clearAllTimers();
      isTransitioning = false;
      activeBiomeId = HOME_BIOME_PALETTE[biomeId] ? biomeId : (activeBiomeId || 'grassland');
      var pal = HOME_BIOME_PALETTE[activeBiomeId];
      if (doc.documentElement && doc.documentElement.style && doc.documentElement.style.setProperty) {
        doc.documentElement.style.setProperty('--accent', pal.accent);
        doc.documentElement.style.setProperty('--glow', pal.glow);
      }

      page = 'biome_levels';
      phase = 'idle';
      selectedStoneIdx = -1;

      if (platformLabelsHost) platformLabelsHost.classList.add('hidden');
      winOverlay.classList.add('hidden');
      homeScreen.classList.add('hidden');
      homeScreen.classList.remove('is-fading');
      topHud.classList.add('hidden');
      bottomDock.classList.add('hidden');
      if (levelStoneCard) levelStoneCard.classList.add('hidden');

      renderBiomeLevelHeaderAndBadges(activeBiomeId);
      if (biomeLevelsScreen) {
        biomeLevelsScreen.classList.remove('hidden', 'is-fading');
      }

      scene3d.setHomeShowcaseMode(true);
      if (typeof scene3d.setHomeBiome === 'function') {
        scene3d.setHomeBiome(activeBiomeId);
      }
      if (typeof scene3d.enterBiomeLevels === 'function') {
        scene3d.enterBiomeLevels(currentStoneConfigs, immediate !== false);
      }
      if (SoundFX && SoundFX.setWaterAmbience) SoundFX.setWaterAmbience(false);
    }

    function transitionPlayToBiomeLevels() {
      if (isTransitioning) return;
      hideHomeTooltip();
      closeFieldNotes();
      if (SoundFX) {
        SoundFX.unlock();
        SoundFX.playTap();
        if (typeof SoundFX.playPromoNote === 'function') SoundFX.playPromoNote(783.99, 0.22, 'triangle', 0.08);
      }

      var built = buildBiomeStoneConfigs(activeBiomeId);
      currentStoneConfigs = built.configs;
      selectedStoneIdx = -1;

      if (checkReducedMotion() || typeof scene3d.enterBiomeLevels !== 'function') {
        showBiomeLevelsScreen(activeBiomeId, true);
        return;
      }

      isTransitioning = true;
      homeScreen.classList.add('is-fading');

      var revealLevelsUi = function () {
        homeScreen.classList.add('hidden');
        homeScreen.classList.remove('is-fading');
        page = 'biome_levels';
        phase = 'idle';
        if (levelStoneCard) levelStoneCard.classList.add('hidden');
        renderBiomeLevelHeaderAndBadges(activeBiomeId);
        if (biomeLevelsScreen) {
          biomeLevelsScreen.classList.remove('hidden', 'is-fading');
        }
      };

      scene3d.enterBiomeLevels(currentStoneConfigs, false, {
        onMidpoint: revealLevelsUi,
        onComplete: function () {
          if (page !== 'biome_levels') revealLevelsUi();
          isTransitioning = false;
        }
      });
    }

    function exitBiomeLevelsToHome() {
      if (isTransitioning) return;
      closeStoneCard();
      if (SoundFX) SoundFX.playTap();

      if (checkReducedMotion() || typeof scene3d.exitBiomeLevelsToHome !== 'function') {
        showHomeScreen();
        return;
      }

      isTransitioning = true;
      if (biomeLevelsScreen) biomeLevelsScreen.classList.add('is-fading');

      var restoreHomeUi = function () {
        if (biomeLevelsScreen) {
          biomeLevelsScreen.classList.add('hidden');
          biomeLevelsScreen.classList.remove('is-fading');
        }
        page = 'home';
        phase = 'idle';
        homeScreen.classList.remove('hidden', 'is-fading');
        selectHomeBiome(activeBiomeId, false);
      };

      scene3d.exitBiomeLevelsToHome(false, {
        onMidpoint: restoreHomeUi,
        onComplete: function () {
          if (page !== 'home') restoreHomeUi();
          isTransitioning = false;
        }
      });
    }

    function triggerNudgeUnplacedCards() {
      var keys = Object.keys(cardButtons);
      for (var k = 0; k < keys.length; k++) {
        var btn = cardButtons[keys[k]];
        if (!btn.classList.contains('is-placed')) {
          btn.classList.remove('is-nudge');
          void btn.offsetWidth;
          btn.classList.add('is-nudge');
        }
      }
    }

    function renderCardsTray() {
      cardsTray.innerHTML = '';
      cardButtons = {};
      var ordered = shuffleNonSolvedCards(levelData.cards);
      cardsTray.setAttribute('data-count', String(ordered.length));

      for (var c = 0; c < ordered.length; c++) {
        (function (card) {
          var btn = doc.createElement('button');
          btn.type = 'button';
          btn.className = 'animal-card';
          btn.setAttribute('data-card-id', card.id);
          btn.setAttribute('aria-label', card.name);

          var iconWrap = doc.createElement('div');
          iconWrap.className = 'card-icon-wrap';
          iconWrap.style.background = card.tintCss;
          if (CREATURE_SVGS[card.id]) {
            iconWrap.innerHTML = CREATURE_SVGS[card.id];
          } else {
            if (global.console && typeof global.console.warn === 'function') {
              global.console.warn('[FoodChainUI] Missing card icon for: ' + card.name + ' (' + card.id + ')');
            }
            iconWrap.innerHTML = MISSING_SVG;
          }

          var nameEl = doc.createElement('div');
          nameEl.className = 'card-name';
          nameEl.textContent = card.name;

          var checkEl = doc.createElement('span');
          checkEl.className = 'card-check';
          checkEl.textContent = 'OK';

          btn.appendChild(iconWrap);
          btn.appendChild(nameEl);
          btn.appendChild(checkEl);

          btn.addEventListener('click', function () {
            if (page !== 'game' || phase !== 'build') return;
            if (btn.classList.contains('is-placed')) return;

            if (SoundFX) {
              SoundFX.unlock();
              SoundFX.playTap();
            }

            if (selectedCardId === card.id) {
              selectedCardId = null;
              btn.classList.remove('is-selected');
              scene3d.setSelectedMode(false);
              setFeedback('Tap a card below, then tap a 3D platform!', 'info');
              return;
            }

            var prev = selectedCardId ? cardButtons[selectedCardId] : null;
            if (prev) prev.classList.remove('is-selected');

            selectedCardId = card.id;
            btn.classList.remove('is-wrong', 'is-nudge');
            btn.classList.add('is-selected');
            scene3d.setSelectedMode(true);
            setFeedback('Now tap a 3D platform for ' + card.name + '!', 'info');
          });

          cardsTray.appendChild(btn);
          cardButtons[card.id] = btn;
        })(ordered[c]);
      }
    }

    function startBiomeGame(biomeId, levelIdOrNum) {
      activeBiomeId = biomeId || 'grassland';
      levelData = global.FoodChainConfig.getBiomeLevel(activeBiomeId, levelIdOrNum);
      activeLevelId = levelData.biome.levelId;
      cardById = {};
      for (var i = 0; i < levelData.cards.length; i++) {
        cardById[levelData.cards[i].id] = levelData.cards[i];
      }
      if (hudTitle) {
        hudTitle.textContent = levelData.biome.name + ' Lv ' + levelData.biome.levelNumber;
      }

      homeScreen.classList.add('hidden');
      if (biomeLevelsScreen) biomeLevelsScreen.classList.add('hidden');
      if (levelStoneCard) levelStoneCard.classList.add('hidden');
      topHud.classList.remove('hidden');
      bottomDock.classList.remove('hidden');

      page = 'game';
      scene3d.setHomeShowcaseMode(false);
      scene3d.setBiome(activeBiomeId);
      if (scene3d.setStepCount) scene3d.setStepCount(levelData.cards.length);
      scene3d.setGameplayVisible(true);
      scene3d.resetView();
      if (SoundFX && SoundFX.setWaterAmbience) SoundFX.setWaterAmbience(activeBiomeId === 'grassland');
      startBuildPhase();
    }

    function startBuildPhase() {
      clearAllTimers();
      phase = 'build';
      selectedCardId = null;
      slotsPlaced = new Array(levelData.cards.length);
      for (var sIdx = 0; sIdx < slotsPlaced.length; sIdx++) slotsPlaced[sIdx] = null;
      placedCount = 0;
      testedWhatIf = {};
      activeWhatIfCardId = null;

      winOverlay.classList.add('hidden');
      bottomDock.classList.remove('hidden');
      hideAllDockPanels();
      cardsTray.classList.remove('hidden');

      scene3d.resetBoard();
      renderCardsTray();
      updatePlatformLabels(scene3d.getProjectedLabels());
      setFeedback('Tap a card below, then tap a 3D platform!', 'info');
    }

    function beginEnergyFlow() {
      phase = 'energy';
      selectedCardId = null;
      scene3d.setSelectedMode(false);
      setFeedback('Sun energy is flowing through your ' + levelData.biome.name.toLowerCase() + ' chain!', 'energy');

      addTimer(function () {
        scene3d.playEnergySequence({
          onStep: function (slotIndex) {
            if (SoundFX) SoundFX.playEnergyHop(slotIndex);
            var stepCardId = slotsPlaced[slotIndex];
            var stepCard = stepCardId ? cardById[stepCardId] : null;
            if (stepCard) {
              setFeedback('Energy reaches ' + stepCard.name.toLowerCase() + '!', 'energy');
            }
          },
          onComplete: function () {
            addTimer(function () {
              phase = 'won';
              if (Progress) Progress.markCompleted(activeBiomeId, activeLevelId);
              if (SoundFX) SoundFX.playWin();

              var names = [levelData.biome.isDetritus ? 'Detritus' : 'Sun'];
              for (var c = 0; c < levelData.cards.length; c++) {
                names.push(levelData.cards[c].name);
              }
              if (winChainPill) winChainPill.textContent = names.join(' -> ');
              if (winDesc) winDesc.textContent = levelData.biome.winDescription;
              if (winNextBtn) {
                var lvList = global.FoodChainConfig.getBiomeLevels(activeBiomeId);
                winNextBtn.classList.toggle('hidden', levelData.biome.levelNumber >= lvList.length);
              }

              winOverlay.classList.remove('hidden');
              updatePlatformLabels(scene3d.getProjectedLabels());
            }, 340);
          }
        });
      }, 650);
    }

    function handleBuildPlatformTap(slotIndex) {
      if (slotsPlaced[slotIndex]) {
        openPlacedInspect(slotIndex);
        return;
      }
      if (inspectedSlotIdx !== -1) {
        closePlacedInspect(true);
      }

      if (!selectedCardId) {
        triggerNudgeUnplacedCards();
        setFeedback('Tap a card below first, then tap platform ' + (slotIndex + 1) + '!', 'info');
        return;
      }

      var card = cardById[selectedCardId];
      var btn = cardButtons[selectedCardId];
      if (!card || !btn) return;

      if (card.order === slotIndex) {
        slotsPlaced[slotIndex] = card.id;
        placedCount += 1;
        selectedCardId = null;
        if (Progress && Progress.markDiscovered) Progress.markDiscovered(card.id);
        btn.classList.remove('is-selected', 'is-wrong');
        btn.classList.add('is-placed');
        btn.disabled = true;

        scene3d.setSelectedMode(false);
        scene3d.placeCreature(slotIndex, card.id);
        updatePlatformLabels(scene3d.getProjectedLabels());
        if (SoundFX) {
          var playedClip = SoundFX.playAnimalSound && SoundFX.playAnimalSound(card.id);
          if (!playedClip) SoundFX.playCorrect();
        }
        setFeedback(card.correctReason || ('Great job! ' + card.name + ' goes here!'), 'success');

        if (placedCount >= levelData.cards.length) {
          beginEnergyFlow();
        }
      } else {
        if (SoundFX) SoundFX.playWrong();
        scene3d.highlightWrongPlatform(slotIndex);
        btn.classList.remove('is-wrong');
        void btn.offsetWidth;
        btn.classList.add('is-wrong');

        var wrongMsg = (card.wrongReasons && card.wrongReasons[slotIndex])
          || ('Oops! ' + card.name + ' does not belong on platform ' + (slotIndex + 1) + '.');
        setFeedback(wrongMsg, 'wrong');
      }
    }

    function enterWhatIfChoose() {
      clearAllTimers();
      phase = 'whatif_choose';
      activeWhatIfCardId = null;

      winOverlay.classList.add('hidden');
      bottomDock.classList.remove('hidden');
      hideAllDockPanels();
      whatIfChoosePanel.classList.remove('hidden');

      scene3d.resetWhatIfVisuals();
      scene3d.setWhatIfChooseMode();
      updatePlatformLabels(scene3d.getProjectedLabels());
      setFeedback('Tap any 3D platform to remove that living thing!', 'info');
    }

    function startWhatIfPredict(cardId) {
      var scenario = levelData.whatIfMap[cardId];
      if (!scenario) return;
      activeWhatIfCardId = cardId;
      phase = 'whatif_predict';

      if (SoundFX) SoundFX.playRemove();
      scene3d.previewWhatIfRemoval(cardId);
      updatePlatformLabels(scene3d.getProjectedLabels());

      hideAllDockPanels();
      whatIfPredictPanel.innerHTML = '';
      var choices = shuffleArray(scenario.choices);

      for (var c = 0; c < choices.length; c++) {
        (function (choice) {
          var btn = doc.createElement('button');
          btn.type = 'button';
          btn.className = 'predict-btn';
          btn.textContent = choice.text;
          btn.addEventListener('click', function () {
            if (phase !== 'whatif_predict') return;
            resolveWhatIfPrediction(btn, choice, scenario);
          });
          whatIfPredictPanel.appendChild(btn);
        })(choices[c]);
      }

      whatIfPredictPanel.classList.remove('hidden');
      setFeedback(scenario.question, 'energy');
    }

    function resolveWhatIfPrediction(pickedBtn, pickedChoice, scenario) {
      phase = 'whatif_anim';
      var buttons = whatIfPredictPanel.querySelectorAll('.predict-btn');
      for (var i = 0; i < buttons.length; i++) {
        var b = buttons[i];
        b.disabled = true;
        var matchesCorrect = false;
        for (var j = 0; j < scenario.choices.length; j++) {
          if (scenario.choices[j].text === b.textContent && scenario.choices[j].isCorrect) {
            matchesCorrect = true;
            break;
          }
        }
        if (b === pickedBtn) {
          b.classList.add(pickedChoice.isCorrect ? 'is-correct' : 'is-wrong-pick');
        } else if (matchesCorrect) {
          b.classList.add('is-correct');
        } else {
          b.classList.add('is-dim');
        }
      }

      if (SoundFX) {
        if (pickedChoice.isCorrect) SoundFX.playCorrect();
        else SoundFX.playWrong();
      }

      setFeedback(
        pickedChoice.isCorrect
          ? 'Great prediction! Watch what happens on the island...'
          : 'Good try! Watch the real food chain reaction...',
        pickedChoice.isCorrect ? 'success' : 'info'
      );

      var effects = scenario.effects || [];
      scene3d.setBrokenLinks(scenario.brokenLinks || []);

      for (var eIdx = 0; eIdx < effects.length; eIdx++) {
        (function (eff, delayMs) {
          addTimer(function () {
            scene3d.applyWhatIfEffect(eff);
            if (SoundFX) {
              if (eff.kind === 'grow' || eff.kind === 'multiply') SoundFX.playGrow();
              else if (eff.kind === 'shrink' || eff.kind === 'starve') SoundFX.playShrink();
            }
          }, delayMs);
        })(effects[eIdx], 380 + eIdx * 420);
      }

      var endDelay = 380 + effects.length * 420 + 520;
      addTimer(function () {
        phase = 'whatif_result';
        testedWhatIf[activeWhatIfCardId] = true;
        hideAllDockPanels();
        if (wiResultTitle) {
          wiResultTitle.textContent = pickedChoice.isCorrect ? 'Nice prediction!' : 'Here is what happened!';
        }
        if (wiResultBody) {
          wiResultBody.textContent = scenario.explanation;
        }
        whatIfResultPanel.classList.remove('hidden');
        setFeedback('Explore another living thing or Play Again!', 'success');
      }, endDelay);
    }

    function handleCanvasTapSlot(slotIndex) {
      if (page !== 'game') return;
      if (slotIndex < 0) {
        if (phase === 'build' && inspectedSlotIdx !== -1) {
          closePlacedInspect(true);
        }
        return;
      }
      if (phase !== 'build' && phase !== 'whatif_choose') return;
      if (SoundFX) SoundFX.unlock();
      if (phase === 'build') {
        handleBuildPlatformTap(slotIndex);
      } else if (phase === 'whatif_choose') {
        var cardId = slotsPlaced[slotIndex];
        if (cardId) startWhatIfPredict(cardId);
      }
    }

    // Wire Home, Biome Level Stones & Game navigation
    bindMuteButton(homeMuteBtn);
    bindMuteButton(biomeLevelsMuteBtn);
    bindMuteButton(muteBtn);
    syncAllMuteButtons();

    if (waxSealBtns && waxSealBtns.length) {
      for (var wIdx = 0; wIdx < waxSealBtns.length; wIdx++) {
        (function (btn) {
          btn.addEventListener('click', function () {
            selectHomeBiome(btn.getAttribute('data-biome'), true);
          });
        })(waxSealBtns[wIdx]);
      }
    }

    if (homeNotesBtn) {
      homeNotesBtn.addEventListener('click', function () {
        openFieldNotes(activeBiomeId);
      });
    }

    if (notesCloseBtn) {
      notesCloseBtn.addEventListener('click', function () {
        if (SoundFX) SoundFX.playTap();
        closeFieldNotes();
      });
    }

    if (notesModal) {
      notesModal.addEventListener('click', function (e) {
        if (e && e.target === notesModal) closeFieldNotes();
      });
    }

    if (notesTabs && notesTabs.querySelectorAll) {
      var nTabBtns = notesTabs.querySelectorAll('.notes-tab');
      for (var ntIdx = 0; ntIdx < nTabBtns.length; ntIdx++) {
        (function (tabBtn) {
          tabBtn.addEventListener('click', function () {
            if (SoundFX) SoundFX.playTap();
            renderFieldNotes(tabBtn.getAttribute('data-notes-biome'));
          });
        })(nTabBtns[ntIdx]);
      }
    }

    if (homePlayBtn) {
      homePlayBtn.addEventListener('click', function () {
        transitionPlayToBiomeLevels();
      });
    }

    if (biomeLevelsBackBtn) {
      biomeLevelsBackBtn.addEventListener('click', function () {
        exitBiomeLevelsToHome();
      });
    }

    if (stoneCardClose) {
      stoneCardClose.addEventListener('click', function () {
        if (SoundFX) SoundFX.playTap();
        closeStoneCard();
      });
    }

    if (levelStartBtn) {
      levelStartBtn.addEventListener('click', function () {
        var cfg = currentStoneConfigs[selectedStoneIdx];
        if (!cfg || !cfg.unlocked) return;
        if (SoundFX) {
          SoundFX.unlock();
          SoundFX.playTap();
        }
        startBiomeGame(activeBiomeId, cfg.id);
      });
    }

    if (backLevelsBtn) {
      backLevelsBtn.addEventListener('click', function () {
        if (SoundFX) SoundFX.playTap();
        showBiomeLevelsScreen(activeBiomeId, true);
      });
    }

    if (inspectCloseBtn) {
      inspectCloseBtn.addEventListener('click', function () {
        if (SoundFX) SoundFX.playTap();
        closePlacedInspect(true);
        setFeedback('Pick the next living thing or tap any placed one to inspect!', 'info');
      });
    }

    if (resetViewBtn) {
      resetViewBtn.addEventListener('click', function () {
        if (SoundFX) SoundFX.playTap();
        closePlacedInspect(true);
        scene3d.resetView();
      });
    }

    if (winWhatIfBtn) {
      winWhatIfBtn.addEventListener('click', function () {
        if (SoundFX) SoundFX.playTap();
        enterWhatIfChoose();
      });
    }

    if (winReplayBtn) {
      winReplayBtn.addEventListener('click', function () {
        if (SoundFX) SoundFX.playTap();
        startBuildPhase();
      });
    }

    if (winLevelsBtn) {
      winLevelsBtn.addEventListener('click', function () {
        if (SoundFX) SoundFX.playTap();
        showBiomeLevelsScreen(activeBiomeId, true);
      });
    }

    if (winNextBtn) {
      winNextBtn.addEventListener('click', function () {
        if (SoundFX) SoundFX.playTap();
        var nextNum = (levelData.biome.levelNumber || 1) + 1;
        startBiomeGame(activeBiomeId, nextNum);
      });
    }

    if (wiChooseReplay) {
      wiChooseReplay.addEventListener('click', function () {
        if (SoundFX) SoundFX.playTap();
        startBuildPhase();
      });
    }

    if (wiTryAnother) {
      wiTryAnother.addEventListener('click', function () {
        if (SoundFX) SoundFX.playTap();
        enterWhatIfChoose();
      });
    }

    if (wiResultReplay) {
      wiResultReplay.addEventListener('click', function () {
        if (SoundFX) SoundFX.playTap();
        startBuildPhase();
      });
    }

    global.addEventListener('resize', function () {
      scene3d.resize(global.innerWidth, global.innerHeight);
      updatePlatformLabels(scene3d.getProjectedLabels());
    });

    if (global.FoodChainModels && global.FoodChainModels.preloadSpeciesAssets) {
      global.FoodChainModels.preloadSpeciesAssets();
    }

    showHomeScreen();

    return {
      getState: function () {
        return {
          page: page,
          phase: phase,
          activeBiomeId: activeBiomeId,
          activeLevelId: activeLevelId,
          selectedCardId: selectedCardId,
          slotsPlaced: slotsPlaced.slice(),
          placedCount: placedCount,
          testedWhatIf: Object.assign({}, testedWhatIf)
        };
      },
      scene3d: scene3d,
      showHomeScreen: showHomeScreen,
      showBiomeLevelsScreen: showBiomeLevelsScreen,
      startBiomeGame: startBiomeGame,
      handleHomeCreatureTap: handleHomeCreatureTap,
      handleLevelStoneTap: handleLevelStoneTap
    };
  }

  global.FoodChain3DMain = {
    initGame: initGame
  };

  if (global.document && !global.__FOOD_CHAIN_3D_NO_AUTO_INIT__) {
    if (global.document.readyState === 'loading') {
      global.document.addEventListener('DOMContentLoaded', function () {
        global.FoodChain3DApp = initGame();
      });
    } else {
      global.FoodChain3DApp = initGame();
    }
  }
})(window);
