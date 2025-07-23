import React from 'react';

type DeleteCourseModalProps = {
  isOpen: boolean;
  confirmCode: string;
  setConfirmCode: (val: string) => void;
  course: any;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

const DeleteCourseModal: React.FC<DeleteCourseModalProps> = ({
  isOpen,
  confirmCode,
  setConfirmCode,
  course,
  onClose,
  onConfirm,
}) => {
  if (!isOpen || !course) return null;

  const isCodeValid = confirmCode === course.code;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50">
      <div className="bg-white p-6 rounded shadow-lg w-96">
        <h3 className="text-lg font-semibold text-gray-800 mb-4">
          Confirm Delete
        </h3>
        <p className="text-sm text-gray-700 mb-4">
          To confirm deletion of <strong>{course.title}</strong>, please enter the course join code.
        </p>

        <input
          type="text"
          maxLength={5}
          placeholder="Enter course code"
          value={confirmCode}
          onChange={(e) => setConfirmCode(e.target.value)}
          className="w-full mb-4 px-4 py-2 border border-gray-300 rounded focus:outline-none focus:ring-2 focus:ring-red-500"
        />

        <div className="flex justify-end space-x-3">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
          >
            Cancel
          </button>
          <button
            disabled={!isCodeValid}
            onClick={onConfirm}
            className={`px-4 py-2 text-white rounded transition ${
              isCodeValid
                ? 'bg-red-600 hover:bg-red-700'
                : 'bg-red-300 cursor-not-allowed'
            }`}
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
};

export default DeleteCourseModal;
