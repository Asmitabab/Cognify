import { CheckCircle } from "lucide-react";

export default function ThankYouPage() {
  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
      <div className="bg-gray-800 border border-gray-700 p-10 rounded-2xl shadow-xl text-center space-y-4 max-w-md w-full">
        <CheckCircle className="mx-auto h-16 w-16 text-green-400" />
        <h1 className="text-3xl font-bold text-gray-100">Thank You!</h1>
        <p className="text-gray-300 text-lg">
          Your test has been successfully submitted.
        </p>
        <p className="text-gray-500 text-sm pt-2">
            We have received your responses and will be in touch with the next steps shortly.
        </p>
      </div>
    </div>
  );
}
