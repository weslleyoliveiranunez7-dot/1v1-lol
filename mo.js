"use strict";
(() => {
    const w = window;
    const V = (p) => new T.Vector3(...p);
    const mat = (color) => new T.MeshPhongMaterial({ color, flatShading: true, shininess: 12, specular: '#222222' });
    let cor = '#3d434c';
    try {
        cor = localStorage.getItem('battlegrounds-luva') || cor;
    }
    catch (_) { }
    const luva = mat(cor), tira = mat('#2a2e35'), pele = mat('#c98f68'), manga = mat('#59663f'), unha = mat('#dcaa92'), dedos2 = mat('#c98f68'), placa = mat('#15171a');
    // [nome, cor da luva, tira, dedos cobertos, placas, sem luva]
    const MODELOS = [
        ['Tática', '#3d434c', '#2a2e35', false, false, false],
        ['Fechada', '#1f2226', '#3a3f47', true, false, false],
        ['Motoqueiro', '#1a1a1d', '#9b1f24', true, true, false],
        ['Deserto', '#b49a6c', '#6e5c3d', false, true, false],
        ['Sem luva', '#c98f68', '#c98f68', false, false, true]
    ];
    let atual = 0;
    try {
        atual = Number(localStorage.getItem('battlegrounds-modelo-luva')) % MODELOS.length || 0;
    }
    catch (_) { }
    function vestir(trocaCor) {
        const [, c, t, coberto, dura, nua] = MODELOS[atual];
        if (trocaCor || nua)
            luva.color.set(c);
        tira.color.set(t);
        dedos2.color.set(coberto ? c : '#c98f68');
        placa.visible = dura;
        unha.visible = !coberto;
    }
    vestir(false);
    w.Luvas = { cor: () => '#' + luva.color.getHexString(), pintar(c) { luva.color.set(c); try {
            localStorage.setItem('battlegrounds-luva', c);
        }
        catch (_) { } } };
    function bola(pai, m, r, p) {
        const o = new T.Mesh(new T.SphereGeometry(r, 7, 5), m);
        o.position.copy(p);
        pai.add(o);
        return o;
    }
    // segmento facetado de a até b
    function seg(pai, m, a, b, r0, r1) {
        const v = b.clone().sub(a), o = new T.Mesh(new T.CylinderGeometry(r1, r0, v.length(), 7), m);
        o.position.copy(a).addScaledVector(v, .5);
        o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v.normalize());
        pai.add(o);
        return o;
    }
    // pts = base, junta 1, junta 2, ponta
    function dedo(g, pts, r, i) {
        const p = pts.map(V), ossos = [];
        const eixo = p[1].clone().sub(p[0]).cross(p[3].clone().sub(p[2])).normalize();
        let pai = g, origem = new T.Vector3();
        for (let k = 0; k < 3; k++) {
            const osso = new T.Group(), fim = p[k + 1].clone().sub(p[k]), r0 = r * (1 - k * .13), m = k ? dedos2 : luva;
            osso.position.copy(p[k]).sub(origem);
            pai.add(osso);
            bola(osso, m, r0 * 1.04, new T.Vector3());
            seg(osso, m, new T.Vector3(), fim, r0, r0 * .87);
            if (k === 1)
                seg(osso, tira, new T.Vector3(), fim.clone().multiplyScalar(.18), r0 * 1.12, r0 * 1.12); // barra da luva
            if (k === 2) {
                bola(osso, dedos2, r0 * .87, fim);
                const fora = p[3].clone().sub(g.userData.centro).normalize();
                bola(osso, unha, r0 * .6, fim.clone().multiplyScalar(.65).addScaledVector(fora, r0 * .55));
            }
            if (k < 2) { // placa rígida nas juntas
                const fora = p[k].clone().sub(g.userData.centro).normalize();
                bola(osso, placa, r0 * (k ? .75 : 1), fora.multiplyScalar(r0 * .7));
            }
            ossos.push(osso);
            pai = osso;
            origem = p[k];
        }
        return { ossos, eixo, i };
    }
    function mao(pai, [x, y, z], ombro, apoio, faca) {
        let antes = 0;
        const g = new T.Group();
        pai.add(g);
        g.userData.centro = V([x, y, z]);
        const dedos = [];
        const pulso = apoio ? [x + .07, y - .055, z - .07] : [x - .035, y - .04, z - .075];
        if (!apoio) { // mão do gatilho
            seg(g, luva, V(pulso), V([x - .038, y - .008, z - .028]), .033, .037);
            seg(g, luva, V([x - .038, y - .008, z - .028]), V([x - .034, y + .022, z + .002]), .037, .024);
            dedos.push(dedo(g, [[x - .034, y + .025, z], [x - .031, y + .043, z + .036], [x - .022, y + .047, z + .064], [x - .006, y + .044, z + .082]], .0145, 0));
            for (let i = 0; i < 3; i++) {
                const h = y + .006 - i * .025;
                dedos.push(dedo(g, [[x - .036, h, z - .005], [x - .029, h - .004, z + .038], [x + .002, h - .008, z + .054], [x + .03, h - .01, z + .03]], .0145 - i * .0005, i + 1));
            }
            dedos.push(dedo(g, [[x - .012, y + .004, z - .045], [x + .024, y + .024, z - .026], [x + .035, y + .029, z + .006], [x + .034, y + .028, z + .036]], .018, 4));
        }
        else { // mão de apoio: palma embaixo, dedos sobem pelo outro lado
            seg(g, luva, V(pulso), V([x + .033, y - .034, z - .022]), .033, .038);
            seg(g, luva, V([x + .033, y - .034, z - .022]), V([x + .012, y - .042, z + .012]), .038, .03);
            for (let i = 0; i < 4; i++) {
                const f = z - .035 + i * .027;
                dedos.push(dedo(g, [[x + .022, y - .042, f], [x - .022, y - .045, f], [x - .049, y - .016, f + .004], [x - .047, y + .027, f + .006]], .0145, i));
            }
            dedos.push(dedo(g, [[x + .033, y - .032, z - .022], [x + .051, y - .002, z + .006], [x + .052, y + .019, z + .033], [x + .045, y + .026, z + .062]], .018, 4));
        }
        const a = V(pulso), b = V(ombro), em = (k) => a.clone().lerp(b, k);
        const faixas = [
            [0, .09, luva, .036, .04], [.09, .15, tira, .043, .044], [.15, .24, pele, .04, .047],
            [.24, .31, tira, .052, .054], [.31, .35, manga, .062, .056], [.35, 1, manga, .058, .088]
        ];
        for (const [i, f, m, r0, r1] of faixas) {
            seg(g, m, em(i), em(f), r0, r1);
            bola(g, m, r0, em(i));
        }
        // animação: respiração, aperto do gatilho e mão aberta na recarga
        const gancho = g.children[0];
        gancho.frustumCulled = false;
        gancho.onBeforeRender = () => {
            const t = performance.now() / 1000, tiro = Math.max(0, 1 - (performance.now() - (w.disparo || 0)) / 140);
            const aberta = apoio ? Math.min(1, Math.max(0, -g.position.y) / .06) : 0;
            let solta = 0;
            if (faca) { // o pulso gira junto com a faca e os dedos abrem para o cabo passar
                const giro = faca.f.rotation.z + .25, s = faca.solto.rotation.z, pivo = new T.Vector3(0, .02, 0);
                g.rotation.set(Math.sin(s) * .16, Math.sin(giro * .5) ** 2 * .25, Math.sin(giro) * .45);
                g.position.copy(pivo).sub(pivo.clone().applyEuler(g.rotation));
                solta = (1 - Math.cos(s)) / 2;
                const meia = Math.floor((s + Math.PI / 2) / Math.PI);
                if (meia !== antes) {
                    Som.metal(3400, .16);
                    antes = meia;
                }
            }
            else if (apoio) { // clique do carregador ao tirar e ao encaixar
                const fora = g.position.y < -.06 ? 1 : g.position.y > -.02 ? 0 : antes;
                if (fora !== antes) {
                    Som.metal(fora ? 1300 : 2100, .35);
                    antes = fora;
                }
            }
            for (const d of dedos) {
                let c = Math.sin(t * 2 + d.i * .7) * .025 - aberta * (d.i === 4 ? .25 : .45);
                c -= solta * [.15, .6, .65, .6, .2][d.i];
                if (!apoio && d.i === 0)
                    c += Math.sin(tiro * Math.PI) * .22;
                d.ossos.forEach((o, k) => o.quaternion.setFromAxisAngle(d.eixo, c * [.5, 1, .8][k]));
            }
        };
        return g;
    }
    const botao = document.createElement('button');
    botao.id = 'luvas';
    const rotulo = () => { botao.textContent = '🧤 ' + MODELOS[atual][0]; };
    const proxima = () => {
        atual = (atual + 1) % MODELOS.length;
        vestir(true);
        rotulo();
        try {
            localStorage.setItem('battlegrounds-modelo-luva', String(atual));
            if (!MODELOS[atual][5])
                localStorage.setItem('battlegrounds-luva', MODELOS[atual][1]);
        }
        catch (_) { }
    };
    botao.style.cssText = 'position:fixed;left:8px;top:45%;z-index:9999;padding:8px 10px;border:0;border-radius:8px;background:#000a;color:#fff;font:600 13px sans-serif';
    botao.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); proxima(); });
    addEventListener('keydown', e => { if (e.code === 'KeyL' && !(e.target instanceof HTMLInputElement))
        proxima(); });
    rotulo();
    document.body.appendChild(botao);
    const fp = w.ModelosFP;
    for (const t in fp) {
        const m = fp[t];
        for (const c of [...m.arma.children])
            if (c.isGroup && c !== (m.faca && m.faca.f))
                m.arma.remove(c);
        mao(m.arma, m.d.dir, [-.14, -.4, -.44], false, m.faca);
        m.esq = mao(m.arma, m.d.esq, [.46, -.38, -.12], true);
        if (m.faca)
            m.esq.visible = false;
    }
})();
