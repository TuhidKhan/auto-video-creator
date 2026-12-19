export default function Footer() {
  return (
    <footer className="mt-10 border-t border-slate-200 py-6 text-center text-sm text-slate-500">
      <p>
        Developed by <span className="font-medium text-slate-700">Tuhid Khan</span>
      </p>
      <p className="mt-2 flex items-center justify-center gap-4">
        <a
          href="https://github.com/TuhidKhan"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-indigo-600"
        >
          GitHub
        </a>
        <a
          href="https://www.linkedin.com/in/tuhid-khan/"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-indigo-600"
        >
          LinkedIn
        </a>
      </p>
    </footer>
  );
}