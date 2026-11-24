export function BrandMark() {
  return (
    <span className="brand-mark" aria-hidden="true">
      <svg viewBox="0 0 56 56" fill="none">
        <path
          d="M12 5h23l15 15v25a6 6 0 0 1-6 6H12a6 6 0 0 1-6-6V11a6 6 0 0 1 6-6Z"
          fill="currentColor"
        />
        <path
          d="m35 5 15 15H39a4 4 0 0 1-4-4V5Z"
          fill="#ffffff"
          fillOpacity=".16"
        />
        <circle cx="39" cy="16" r="3.5" fill="#edbd90" />
        <path d="m14 29 24-8-9 23-5-10-10-5Z" fill="#fffdf5" />
        <path d="m24 34 14-13" stroke="#284fc5" strokeWidth="1.5" />
        <path
          d="M12 40c-2 5 2 7 6 5"
          stroke="#a7b9e7"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeDasharray="2 3"
        />
      </svg>
    </span>
  );
}

export function BrandName() {
  return (
    <span className="brand-name">
      потеряшки <span className="brand-campus">МАИ</span>
    </span>
  );
}
