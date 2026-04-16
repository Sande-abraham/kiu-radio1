export default function Placeholder({ title }: { title: string }) {
  return (
    <div className="h-[60vh] flex flex-col items-center justify-center space-y-4 text-center">
      <div className="w-20 h-20 bg-slate-900 rounded-3xl flex items-center justify-center border border-slate-800">
        <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
      <h1 className="text-3xl font-bold text-white">{title}</h1>
      <p className="text-slate-500 max-w-md">We're currently updating this section with fresh content. Please check back in a few moments!</p>
    </div>
  );
}
