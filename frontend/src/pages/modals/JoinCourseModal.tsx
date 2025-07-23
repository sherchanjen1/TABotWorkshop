import React from 'react';

type JoinCourseModalProps = {
  isOpen: boolean;
  code: string;
  onClose: () => void;
  onSubmit: () => void;
  setCode: (code: string) => void;
};

const JoinCourseModal: React.FC<JoinCourseModalProps> = ({
  isOpen,
  code,
  onClose,
  onSubmit,
  setCode,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white w-[500px] max-h-[90vh] rounded-xl shadow-lg flex flex-col overflow-hidden">
  
        {/* Sticky Header */}
        <div className="sticky top-0 bg-white px-8 py-4 border-b z-10">
          <h2 className="text-2xl font-bold text-blue-700">Join a Course</h2>
        </div>
  
        {/* Scrollable Body */}
        <div className="px-8 py-6 overflow-y-auto flex-1">
          <label className="block font-medium text-gray-700 mb-2">
            Enter the 5-digit Course Code
          </label>
          <input
            type="text"
            maxLength={5}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            placeholder="e.g. 12345"
          />
        </div>
  
        {/* Sticky Footer */}
        <div className="px-8 py-4 border-t bg-white flex justify-end space-x-2">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-300 rounded hover:bg-gray-400"
          >
            Cancel
          </button>
          <button
            onClick={onSubmit}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
  
};

export default JoinCourseModal;
