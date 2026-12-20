for (const form of document.querySelectorAll('[data-subject-limit]')) {
  const limit = Number(form.dataset.subjectLimit)
  const subjects = [...form.querySelectorAll('input[name="subjectId"]')]
  const summary = form.querySelector('[data-subject-summary]')
  const submit = form.querySelector('button[type="submit"]')

  function updateSelection() {
    const picked = subjects.filter(subject => subject.checked)
    const names = picked.map(subject => subject.closest('label').querySelector('.subject-name').textContent)
    const small = document.createElement('small')
    small.textContent = names.length ? names.join(', ') : summary.dataset.emptyHint
    summary.replaceChildren(
      names.length ? `${names.length} ${names.length === 1 ? 'subject' : 'subjects'} selected` : 'No subjects selected yet',
      small,
    )
    submit.disabled = !names.length
    for (const subject of subjects) {
      subject.disabled = !subject.checked && picked.length >= limit
    }
  }

  form.addEventListener('change', updateSelection, { capture: true })
  window.addEventListener('pageshow', updateSelection)
  updateSelection()
}
