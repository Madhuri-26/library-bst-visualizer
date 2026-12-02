/* =====================================================================
   Library Management System – BST Visualizer
   Key idea: every book is a node; ISBN is the key.
     ISBN smaller than node  -> go LEFT
     ISBN larger than node   -> go RIGHT
   Each algorithm (insert / search / delete / traversal) does its work
   FIRST and is timed with performance.now(). It also records the steps
   it took. The animation then replays those steps slowly, so the
   animation delay is NOT part of the measured time.
   ===================================================================== */

// ---------- 1. BST node: stores book data + left/right child pointers ----------
class Node {
  constructor(isbn, title, author) {
    this.isbn = isbn;       // key (string of 13 digits)
    this.title = title;
    this.author = author;
    this.left = null;       // subtree with SMALLER ISBNs
    this.right = null;      // subtree with LARGER ISBNs
  }
}

let root = null;   // root of the BST
let count = 0;     // number of nodes in the BST
let busy = false;  // true while an animation is running

// Sample data (insertion order creates a nicely shaped tree)
const SAMPLE = [
  ["9780321573513", "Algorithms", "Robert Sedgewick"],
  ["9780134685991", "Effective Java", "Joshua Bloch"],
  ["9780735619678", "Code Complete", "Steve McConnell"],
  ["9780132350884", "Clean Code", "Robert C. Martin"],
  ["9780201633610", "Design Patterns", "Erich Gamma"],
  ["9780596517748", "JavaScript: The Good Parts", "Douglas Crockford"],
  ["9781491946008", "Fluent Python", "Luciano Ramalho"],
  ["9780262033848", "Introduction to Algorithms", "Thomas Cormen"],
  ["9781593279288", "Python Crash Course", "Eric Matthes"]
];

const $ = id => document.getElementById(id);
const less = (a, b) => Number(a) < Number(b); // ISBN-13 fits safely in a JS number

// ---------- 2. BST ALGORITHMS (each returns steps, comparisons and time) ----------

// INSERT: walk down comparing ISBNs until an empty spot is found.
function insertBook(isbn, title, author) {
  const steps = []; let comparisons = 0, status = "inserted";
  const t0 = performance.now();                       // ⏱ timer starts
  const newNode = new Node(isbn, title, author);
  if (root === null) {
    root = newNode; count++;
    steps.push({ msg: "Tree is empty, so the new book becomes the root." });
  } else {
    let cur = root;
    while (true) {
      comparisons++;
      if (isbn === cur.isbn) {                        // duplicate ISBN -> reject
        status = "duplicate";
        steps.push({ isbn: cur.isbn, cls: "delete", msg: `${isbn} = ${cur.isbn} → duplicate ISBN, not inserted.` });
        break;
      }
      if (less(isbn, cur.isbn)) {
        steps.push({ isbn: cur.isbn, msg: `${isbn} < ${cur.isbn} → go LEFT` });
        if (cur.left === null) { cur.left = newNode; count++; break; }
        cur = cur.left;
      } else {
        steps.push({ isbn: cur.isbn, msg: `${isbn} > ${cur.isbn} → go RIGHT` });
        if (cur.right === null) { cur.right = newNode; count++; break; }
        cur = cur.right;
      }
    }
  }
  const time = performance.now() - t0;                // ⏱ timer stops
  if (status === "inserted") steps.push({ isbn, cls: "found", msg: `Empty spot found → "${title}" inserted.` });
  return { status, steps, comparisons, time, flash: status === "inserted" ? { isbn, cls: "found" } : null };
}

// SEARCH: compare with each node and go left or right until found / null.
function searchBook(isbn) {
  const steps = []; let comparisons = 0, found = null;
  const t0 = performance.now();
  let cur = root;
  while (cur !== null) {
    comparisons++;
    if (isbn === cur.isbn) { found = cur; break; }
    if (less(isbn, cur.isbn)) {
      steps.push({ isbn: cur.isbn, msg: `${isbn} < ${cur.isbn} → go LEFT` });
      cur = cur.left;
    } else {
      steps.push({ isbn: cur.isbn, msg: `${isbn} > ${cur.isbn} → go RIGHT` });
      cur = cur.right;
    }
  }
  const time = performance.now() - t0;
  if (found) steps.push({ isbn: found.isbn, cls: "found", msg: `${isbn} = ${found.isbn} → MATCH! Book found.` });
  else steps.push({ cls: "bad", msg: `Reached an empty (null) child → ISBN ${isbn} is not in the library.` });
  return { status: found ? "found" : "notfound", book: found, steps, comparisons, time, flash: found ? { isbn, cls: "found" } : null };
}

// Helper: make 'parent' point to 'child' instead of 'oldNode'
function replaceChild(parent, oldNode, child) {
  if (parent === null) root = child;
  else if (parent.left === oldNode) parent.left = child;
  else parent.right = child;
}

// DELETE: find the node, then handle 3 cases.
function deleteBook(isbn) {
  const steps = []; let comparisons = 0, status = "notfound", title = "";
  const t0 = performance.now();
  let cur = root, parent = null;
  while (cur !== null && cur.isbn !== isbn) {          // search for the node
    comparisons++;
    const goLeft = less(isbn, cur.isbn);
    steps.push({ isbn: cur.isbn, msg: `${isbn} ${goLeft ? "<" : ">"} ${cur.isbn} → go ${goLeft ? "LEFT" : "RIGHT"}` });
    parent = cur; cur = goLeft ? cur.left : cur.right;
  }
  if (cur !== null) {
    comparisons++;                                     // the final "equal" comparison
    status = "deleted"; title = cur.title;
    if (cur.left === null && cur.right === null) {     // CASE 1: leaf node
      steps.push({ isbn: cur.isbn, cls: "delete", msg: "Match found. CASE 1: leaf node → simply remove it." });
      replaceChild(parent, cur, null);
    } else if (cur.left === null || cur.right === null) { // CASE 2: one child
      steps.push({ isbn: cur.isbn, cls: "delete", msg: "Match found. CASE 2: one child → child takes the node's place." });
      replaceChild(parent, cur, cur.left || cur.right);
    } else {                                           // CASE 3: two children
      steps.push({ isbn: cur.isbn, cls: "delete", msg: "Match found. CASE 3: two children → find inorder successor (smallest node in right subtree)." });
      let sp = cur, s = cur.right;
      steps.push({ isbn: s.isbn, msg: `Go RIGHT once to ${s.isbn}, then keep going LEFT.` });
      while (s.left !== null) { sp = s; s = s.left; steps.push({ isbn: s.isbn, msg: `Go LEFT to ${s.isbn}` }); }
      steps.push({ isbn: s.isbn, cls: "found", msg: `Successor is ${s.isbn}. Copy its data into the deleted node, then remove the successor.` });
      cur.isbn = s.isbn; cur.title = s.title; cur.author = s.author;   // copy successor data
      if (sp === cur) sp.right = s.right; else sp.left = s.right;       // unlink successor
    }
    count--;
    steps.push({ msg: `"${title}" deleted. BST property is still valid.` });
  } else {
    steps.push({ cls: "bad", msg: `Reached null → ISBN ${isbn} not found, nothing deleted.` });
  }
  const time = performance.now() - t0;
  return { status, steps, comparisons, time, flash: null };
}

// TRAVERSALS (recursive). 'order' decides when the node is visited.
function traverse(order) {
  const out = []; const t0 = performance.now();
  (function go(n) {
    if (n === null) return;
    if (order === "pre") out.push(n);       // Preorder : Root, Left, Right
    go(n.left);
    if (order === "in") out.push(n);        // Inorder  : Left, Root, Right
    go(n.right);
    if (order === "post") out.push(n);      // Postorder: Left, Right, Root
  })(root);
  const time = performance.now() - t0;
  const steps = out.map(n => ({ isbn: n.isbn, emit: n.isbn, msg: `Visit ${n.isbn} – ${n.title}` }));
  return { steps, comparisons: 0, time, flash: null };
}

// ---------- 3. DRAWING THE TREE (SVG) ----------
const GAP = 128, LEVEL = 90, W = 116, H = 46;

function height(n) { return n === null ? 0 : 1 + Math.max(height(n.left), height(n.right)); }

function render() {
  const pos = new Map(); let idx = 0;
  // x = order of the node in inorder walk, y = depth. This keeps branches from overlapping.
  (function place(n, depth) {
    if (!n) return;
    place(n.left, depth + 1);
    pos.set(n, { x: idx++ * GAP + GAP / 2, y: depth * LEVEL + 34 });
    place(n.right, depth + 1);
  })(root, 0);

  let edges = "", nodes = "";
  pos.forEach((p, n) => {
    [n.left, n.right].forEach(c => {
      if (c) edges += `<line class="edge" x1="${p.x}" y1="${p.y}" x2="${pos.get(c).x}" y2="${pos.get(c).y}"/>`;
    });
    const t = n.title.length > 17 ? n.title.slice(0, 16) + "…" : n.title;
    nodes += `<g class="node" data-isbn="${n.isbn}" transform="translate(${p.x - W / 2},${p.y - H / 2})">
      <title>${n.title} – ${n.author}</title><rect width="${W}" height="${H}" rx="10"/>
      <text class="isbn" x="${W / 2}" y="20">${n.isbn}</text><text class="ttl" x="${W / 2}" y="36">${t}</text></g>`;
  });
  const w = Math.max(idx * GAP, 300), h = height(root) * LEVEL + 20;
  $("tree").innerHTML = root
    ? `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${edges}${nodes}</svg>`
    : `<p class="muted" style="padding:40px;text-align:center">The tree is empty. Add a book!</p>`;

  // click a node -> show details
  document.querySelectorAll(".node").forEach(g => g.onclick = () => showBook(findNode(g.dataset.isbn)));

  // update counts and both tables
  $("stNodes").textContent = count;
  $("stHeight").textContent = height(root);
  const inorder = []; (function go(n) { if (n) { go(n.left); inorder.push(n); go(n.right); } })(root);
  const row = n => `<tr><td>${n.isbn}</td><td>${n.title}</td><td>${n.author}</td></tr>`;
  const head = "<tr><th>ISBN</th><th>Title</th><th>Author</th></tr>";
  $("tblIsbn").innerHTML = head + inorder.map(row).join("");
  // Separate copy sorted by title – the BST itself is untouched
  $("tblTitle").innerHTML = head + [...inorder].sort((a, b) => a.title.localeCompare(b.title)).map(row).join("");
}

function findNode(isbn) { let c = root; while (c && c.isbn !== isbn) c = less(isbn, c.isbn) ? c.left : c.right; return c; }

function showBook(b) {
  $("details").innerHTML = b
    ? `<b>${b.title}</b><br>Author: ${b.author}<br>ISBN: ${b.isbn}`
    : "No book selected.";
}

// ---------- 4. ANIMATION + UI HELPERS ----------
const sleep = ms => new Promise(r => setTimeout(r, ms));
const setButtons = off => document.querySelectorAll("button").forEach(b => b.disabled = off);
function say(text, isError) { const m = $("message"); m.textContent = text; m.className = "message" + (isError ? " error" : ""); }

function markNode(isbn, cls) {
  const el = document.querySelector(`.node[data-isbn="${isbn}"]`);
  if (el) { el.classList.remove("visit"); el.classList.add(cls); }
}

function showStats(r) {
  const us = r.time * 1000;
  $("stTime").textContent = r.time >= 1 ? r.time.toFixed(3) + " ms" : us.toFixed(1) + " µs";
  $("stTime").title = `${r.time.toFixed(5)} ms = ${us.toFixed(2)} µs`;
  $("stCmp").textContent = r.comparisons;
  $("stVisited").textContent = r.steps.filter(s => s.isbn).length;
  $("stNodes").textContent = count;
}

// Replays the recorded steps one by one (this delay is NOT measured)
async function animate(r) {
  busy = true; setButtons(true);
  const delay = Number($("speed").value);
  $("log").innerHTML = "";
  let prev = null;
  for (const s of r.steps) {
    if (prev) { const el = document.querySelector(`.node[data-isbn="${prev}"]`); if (el) { el.classList.remove("visit"); el.classList.add("visited"); } }
    if (s.isbn) markNode(s.isbn, s.cls || "visit");
    const li = document.createElement("li"); li.textContent = s.msg; li.className = s.cls || "";
    $("log").appendChild(li); li.scrollIntoView({ block: "nearest" });
    if (s.emit) $("travOut").textContent += ($("travOut").textContent ? " → " : "") + s.emit;
    prev = s.isbn;
    if (delay) await sleep(delay);
  }
  render();                                        // redraw tree with the final structure
  if (r.flash) markNode(r.flash.isbn, r.flash.cls);
  busy = false; setButtons(false);
}

// Read + validate an ISBN field (exactly 13 digits; hyphens/spaces are ignored)
function readIsbn(id) {
  const v = $(id).value.replace(/[-\s]/g, "");
  if (!/^\d{13}$/.test(v)) { say("Please enter a valid 13-digit ISBN (digits only).", true); return null; }
  return v;
}

// ---------- 5. BUTTON HANDLERS ----------
$("btnAdd").onclick = async () => {
  if (busy) return;
  const title = $("title").value.trim(), author = $("author").value.trim(), isbn = readIsbn("isbn");
  if (!title || !author) return say("Please enter both title and author.", true);
  if (!isbn) return;
  $("travOut").textContent = "–"; $("travName").textContent = "";
  const r = insertBook(isbn, title, author);
  showStats(r);
  say(r.status === "inserted" ? `Inserted "${title}".` : `Duplicate ISBN ${isbn} – book not added.`, r.status !== "inserted");
  if (r.status === "inserted") { $("title").value = $("author").value = $("isbn").value = ""; }
  await animate(r);
};

$("btnSearch").onclick = async () => {
  if (busy) return;
  const isbn = readIsbn("key"); if (!isbn) return;
  const r = searchBook(isbn);
  showStats(r); showBook(r.book);
  say(r.book ? `Found: "${r.book.title}" by ${r.book.author}` : `ISBN ${isbn} not found.`, !r.book);
  await animate(r);
};

$("btnDelete").onclick = async () => {
  if (busy) return;
  const isbn = readIsbn("key"); if (!isbn) return;
  const r = deleteBook(isbn);
  showStats(r);
  say(r.status === "deleted" ? `Deleted ISBN ${isbn}.` : `ISBN ${isbn} not found.`, r.status !== "deleted");
  await animate(r);
};

function runTraversal(order, name) {
  return async () => {
    if (busy) return;
    $("travOut").textContent = ""; $("travName").textContent = name;
    const r = traverse(order);
    showStats(r);
    say(`${name} traversal of ${count} nodes.`);
    await animate(r);
    if (!$("travOut").textContent) $("travOut").textContent = "(tree is empty)";
  };
}
$("btnIn").onclick = runTraversal("in", "Inorder (Left, Root, Right) – ascending ISBN");
$("btnPre").onclick = runTraversal("pre", "Preorder (Root, Left, Right)");
$("btnPost").onclick = runTraversal("post", "Postorder (Left, Right, Root)");

$("btnReset").onclick = () => {
  if (busy) return;
  root = null; count = 0;
  SAMPLE.forEach(b => insertBook(b[0], b[1], b[2]));
  $("log").innerHTML = ""; $("travOut").textContent = "–"; $("travName").textContent = "";
  $("stTime").textContent = "–"; $("stCmp").textContent = 0; $("stVisited").textContent = 0;
  showBook(null); say("Sample data restored."); render();
};

// Press Enter in the search box to search
$("key").addEventListener("keydown", e => { if (e.key === "Enter") $("btnSearch").click(); });

// ---------- 6. START ----------
SAMPLE.forEach(b => insertBook(b[0], b[1], b[2]));
render();
