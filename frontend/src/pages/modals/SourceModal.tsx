import React from 'react';

const SourceModal = ({ isOpen, onClose, chunks }: { isOpen: boolean; onClose: () => void; chunks: string[] }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex justify-center items-center z-50">
      <div className="bg-white max-w-xl w-full p-6 rounded shadow-lg overflow-y-auto max-h-[80vh]">
        <h2 className="text-lg font-bold mb-4">Source Chunks</h2>
        <div className="space-y-4 text-sm text-gray-700">
          {chunks.map((chunk, index) => (
            <div key={index} className="border p-3 rounded bg-gray-50 whitespace-pre-wrap">
              {chunk}
            </div>
          ))}
        </div>
        <button
          onClick={onClose}
          className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Close
        </button>
      </div>
    </div>
  );
};

export default SourceModal;
