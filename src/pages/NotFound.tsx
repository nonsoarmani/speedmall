import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-5xl">🛒</p>
      <h1 className="text-2xl font-extrabold text-slate-900">This aisle does not exist</h1>
      <p className="text-slate-500">The page you are looking for has moved or never opened.</p>
      <Link to="/" className="px-6 py-3 rounded-full bg-slate-900 text-white font-bold">Back to SpeedMall</Link>
    </div>
  );
}
