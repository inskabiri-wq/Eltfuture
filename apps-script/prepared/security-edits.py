# Exact find -> replace edits for the two dashboard pages. Each "find" must match exactly `n` times.
ESC_EAP = "function esc(v){ return String(v ?? '').replace(/[&<>\"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c])); }\nwindow.dashPwd=null;\n"
ESC_FB = "    function esc(v){ return String(v ?? '').replace(/[&<>\"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c])); }\n    window.dashPwd = null;\n\n"
EDITS = {
 'eap': [
  ("function tryLogin(){", ESC_EAP + "function tryLogin(){", 1, "Add esc() and the password variable just above tryLogin()"),
  ("      if(ok){\n", "      if(ok){\n        window.dashPwd=pwd;\n", 1, "Keep the password after a successful login"),
  ("function logout(){", "function logout(){window.dashPwd=null;", 1, "Forget the password on logout"),
  (".getDashboardData();", ".getDashboardData(window.dashPwd);", 1, "Send the password with the data request"),
  ("${T[dashLang].error}: ${err.message||''}", "${T[dashLang].error}: ${esc(err.message||'')}", 1, "Escape the error text"),
  ('<span class="badge badge-${c.type.toLowerCase()}">${c.type}</span>', '<span class="badge badge-${esc(c.type.toLowerCase())}">${esc(c.type)}</span>', 1, "Comments: escape type"),
  ("${c.dept||'—'} · ${c.instr||'—'}", "${esc(c.dept||'—')} · ${esc(c.instr||'—')}", 1, "Comments: escape department and instructor"),
  ('"${c.text}"', '"${esc(c.text)}"', 1, "Comments: escape comment text"),
  ('<span class="badge badge-${r.formType.toLowerCase()}">${r.formType}</span>', '<span class="badge badge-${esc(r.formType.toLowerCase())}">${esc(r.formType)}</span>', 1, "Table: escape type"),
  ("<td>${r.department||'—'}</td><td>${r.course_name||'—'}</td><td>${r.instructor||'—'}</td>", "<td>${esc(r.department||'—')}</td><td>${esc(r.course_name||'—')}</td><td>${esc(r.instructor||'—')}</td>", 1, "Table: escape department, course, instructor"),
  ('r${r.rating_a}">${r.rating_a||\'—\'}', 'r${esc(r.rating_a)}">${esc(r.rating_a||\'—\')}', 1, "Table: escape rating A"),
  ('r${r.rating_b}">${r.rating_b||\'—\'}', 'r${esc(r.rating_b)}">${esc(r.rating_b||\'—\')}', 1, "Table: escape rating B"),
  ('r${r.rating_c}">${r.rating_c||\'—\'}', 'r${esc(r.rating_c)}">${esc(r.rating_c||\'—\')}', 1, "Table: escape rating C"),
  ("${r.comment_d||'—'}", "${esc(r.comment_d||'—')}", 1, "Table: escape comment"),
  ("${r.timestamp||'—'}", "${esc(r.timestamp||'—')}", 1, "Table: escape timestamp"),
 ],
 'feedback': [
  ("    function login() {", ESC_FB + "    function login() {", 1, "Add esc() and the password variable just above login()"),
  ("          if (isValid) {\n", "          if (isValid) {\n            window.dashPwd = password;\n", 1, "Keep the password after a successful login"),
  (".getDashboardData();", ".getDashboardData(window.dashPwd);", 1, "Send the password with the data request"),
  (".exportToExcel();", ".exportToExcel(window.dashPwd);", 1, "Send the password with the export request"),
  ('<span class="feedback-time">${f.timestamp}</span>', '<span class="feedback-time">${esc(f.timestamp)}</span>', 1, "Escape the timestamp (the only sheet value not escaped yet)"),
  ("escapeHtml(f.category || 'General')", "esc(f.category || 'General')", 1, "Use esc() for the category"),
  ("escapeHtml(f.appreciated)", "esc(f.appreciated)", 1, "Use esc() for comments"),
  ("escapeHtml(f.needsImprovement)", "esc(f.needsImprovement)", 1, "Use esc() for comments"),
  ("escapeHtml(f.recommendations)", "esc(f.recommendations)", 1, "Use esc() for comments"),
 ],
}
def apply(text, app):
    for find, repl, n, why in EDITS[app]:
        c = text.count(find)
        if c != n: raise SystemExit(f'{app}: expected {n} match(es), found {c}: {find!r}')
        text = text.replace(find, repl)
    return text
