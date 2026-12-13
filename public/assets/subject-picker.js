for (const form of document.querySelectorAll('[data-subject-limit]')) {
  const limit = Number(form.dataset.subjectLimit)
  const subjects = [...form.querySelectorAll('input[name="subjectId"]')]
  const count = form.querySelector('[data-subject-count]')

  function updateSelection() {
    const selected = subjects.filter(subject => subject.checked).length
    count.textContent = `${selected} of ${limit} subjects selected`
    for (const subject of subjects) {
      subject.disabled = !subject.checked && selected >= limit
    }
  }

  form.addEventListener('change', updateSelection, { capture: true })
  window.addEventListener('pageshow', updateSelection)
  updateSelection()
}
