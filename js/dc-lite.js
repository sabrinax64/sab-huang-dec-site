/*
 * dc-lite: a tiny template runtime for this site.
 *
 * Each page keeps its markup in a <template> with {{holes}}, plus a
 * `class Component extends DCLogic` that returns values from renderVals().
 * dc-lite clones the template once, remembers where every hole is, and on
 * each setState() updates only those spots.
 *
 * Supported:
 *   {{path}} in text and attributes      (dotted lookups, e.g. {{t.name}})
 *   on<Event>="{{handler}}"              (onClick, onPointerDown, onInput…)
 *   <sc-for list="{{items}}" as="item">  (repeat children per item)
 *   <sc-if value="{{flag}}">             (show children when truthy)
 */
(function () {
  'use strict';

  class DCLogic {
    constructor(props) {
      this.props = props || {};
      this.state = {};
    }
    setState(patch) {
      const next = typeof patch === 'function' ? patch(this.state) : patch;
      Object.assign(this.state, next);
      if (this.__schedule) this.__schedule();
    }
  }

  const HOLE = /\{\{\s*([^}]*?)\s*\}\}/g;
  const ONLY_HOLE = /^\s*\{\{\s*([^}]*?)\s*\}\}\s*$/;

  function lookup(path, ctx) {
    if (path === 'true') return true;
    if (path === 'false') return false;
    const parts = path.split('.');
    let v = parts[0] in ctx.locals ? ctx.locals[parts[0]] : ctx.root.vals[parts[0]];
    for (let i = 1; i < parts.length && v != null; i++) v = v[parts[i]];
    return v;
  }

  function fill(str, ctx) {
    return str.replace(HOLE, function (_, p) {
      const v = lookup(p, ctx);
      return v == null ? '' : String(v);
    });
  }

  // An instance is one live copy of a fragment, with its own local names.
  function Instance(fragment, root, locals) {
    this.ctx = { root: root, locals: locals || {} };
    this.updaters = [];
    for (const n of Array.prototype.slice.call(fragment.childNodes)) this.walk(n);
    // read the top-level nodes after walking: sc-for / sc-if swap in anchors
    this.nodes = Array.prototype.slice.call(fragment.childNodes);
  }

  Instance.prototype.walk = function (node) {
    const ctx = this.ctx;
    if (node.nodeType === 3) {
      if (node.nodeValue.indexOf('{{') < 0) return;
      const tpl = node.nodeValue;
      let last = null;
      this.updaters.push(function () {
        const s = fill(tpl, ctx);
        if (s !== last) { node.nodeValue = s; last = s; }
      });
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName.toLowerCase();
    if (tag === 'sc-for') return this.repeat(node);
    if (tag === 'sc-if') return this.branch(node);

    for (const attr of Array.prototype.slice.call(node.attributes)) {
      const name = attr.name, value = attr.value;
      if (name.indexOf('hint-') === 0) { node.removeAttribute(name); continue; }
      if (value.indexOf('{{') < 0) continue;
      if (name.indexOf('on') === 0 && ONLY_HOLE.test(value)) {
        const path = value.match(ONLY_HOLE)[1];
        node.removeAttribute(name);
        node.addEventListener(name.slice(2).toLowerCase(), function (e) {
          const fn = lookup(path, ctx);
          if (typeof fn === 'function') fn(e);
        });
        continue;
      }
      let last = null;
      const isValue = name === 'value' && 'value' in node;
      node.removeAttribute(name);
      this.updaters.push(function () {
        const s = fill(value, ctx);
        if (s === last) return;
        last = s;
        if (isValue) node.value = s; else node.setAttribute(name, s);
      });
    }
    for (const child of Array.prototype.slice.call(node.childNodes)) this.walk(child);
  };

  function takeTemplate(node) {
    // keep the fragment in the template's inert document, so an
    // <img src="{{hole}}"> inside sc-for / sc-if never loads the raw hole
    const frag = node.ownerDocument.createDocumentFragment();
    while (node.firstChild) frag.appendChild(node.firstChild);
    const anchor = document.createComment(node.tagName.toLowerCase());
    node.parentNode.replaceChild(anchor, node);
    return { frag: frag, anchor: anchor };
  }

  Instance.prototype.repeat = function (node) {
    const ctx = this.ctx;
    const listPath = (node.getAttribute('list') || '').replace(HOLE, '$1').trim();
    const as = node.getAttribute('as') || 'item';
    const t = takeTemplate(node);
    const kids = [];
    this.updaters.push(function () {
      const list = lookup(listPath, ctx) || [];
      while (kids.length > list.length) {
        const k = kids.pop();
        for (const n of k.nodes) if (n.parentNode) n.parentNode.removeChild(n);
      }
      for (let i = 0; i < list.length; i++) {
        let k = kids[i];
        if (!k) {
          const locals = Object.assign({}, ctx.locals);
          k = new Instance(t.frag.cloneNode(true), ctx.root, locals);
          for (const n of k.nodes) t.anchor.parentNode.insertBefore(n, t.anchor);
          kids.push(k);
        }
        k.ctx.locals[as] = list[i];
        k.update();
      }
    });
  };

  Instance.prototype.branch = function (node) {
    const ctx = this.ctx;
    const path = (node.getAttribute('value') || '').replace(HOLE, '$1').trim();
    const t = takeTemplate(node);
    let kid = null;
    this.updaters.push(function () {
      const on = !!lookup(path, ctx);
      if (on && !kid) {
        kid = new Instance(t.frag.cloneNode(true), ctx.root, Object.assign({}, ctx.locals));
        for (const n of kid.nodes) t.anchor.parentNode.insertBefore(n, t.anchor);
      } else if (!on && kid) {
        for (const n of kid.nodes) if (n.parentNode) n.parentNode.removeChild(n);
        kid = null;
      }
      if (kid) kid.update();
    });
  };

  Instance.prototype.update = function () {
    for (const u of this.updaters) u();
  };

  function mount(Component, appSel, tplSel) {
    const app = document.querySelector(appSel || '#app');
    const tpl = document.querySelector(tplSel || '#tpl');
    const comp = new Component({});
    const root = { vals: {} };
    const frag = tpl.content.cloneNode(true);
    const inst = new Instance(frag, root, {});
    for (const n of inst.nodes) app.appendChild(n);

    let queued = false;
    function render() {
      queued = false;
      root.vals = comp.renderVals() || {};
      inst.update();
    }
    comp.__schedule = function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(render);
    };
    render();
    if (typeof comp.componentDidMount === 'function') comp.componentDidMount();
    window.addEventListener('pagehide', function () {
      if (typeof comp.componentWillUnmount === 'function') comp.componentWillUnmount();
    });
    return comp;
  }

  window.DCLogic = DCLogic;
  window.DCLite = { mount: mount };
})();
