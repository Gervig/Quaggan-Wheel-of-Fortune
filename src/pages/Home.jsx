import { useState } from "react";

export default function GiveawayForm() {
  const [apiKey, setApiKey] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    alert(`You entered: ${apiKey}`);
  }

  return (
    <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center text-white">
      <div className="bg-gray-800 p-8 rounded-2xl shadow-2xl w-full max-w-md">
        <h1 className="text-3xl font-bold text-red-400 text-center mb-6">
          🎉 Quaggan Wheel of Fortune 🎉
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block">
            <span className="text-sm text-gray-300">
              Enter your GW2 API Key
            </span>
            <input
              type="text"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste your API key here"
              className="mt-1 w-full p-2 rounded-lg bg-gray-700 text-gray-100 placeholder-gray-400 focus:ring-2 focus:ring-red-400 focus:outline-none"
            />
          </label>

          <button
            type="submit"
            className="w-full bg-red-500 hover:bg-red-600 active:bg-red-700 px-4 py-2 rounded-lg font-semibold transition-all"
          >
            Submit
          </button>
        </form>
      </div>

      <p className="text-gray-500 text-sm mt-6">
        Built with <span className="text-blue-400">React</span> +{" "}
        <span className="text-teal-400">TailwindCSS</span>
      </p>
    </div>
  );
}
