// Controlled input. The caller owns filtering, results and keyboard navigation.
export default function ExerciseSearchInput({
  value, onValueChange, ref, onKeyDown, className, placeholder = 'Übung suchen…',
}) {
  return (
    <input
      ref={ref}
      type="search"
      enterKeyHint="search"
      autoComplete="off"
      autoCorrect="off"
      aria-label="Übung suchen"
      placeholder={placeholder}
      value={value}
      onChange={event => onValueChange(event.target.value)}
      onKeyDown={onKeyDown}
      className={className}
    />
  )
}
