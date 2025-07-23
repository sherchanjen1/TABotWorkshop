// Top of your file
import { Player } from '@lottiefiles/react-lottie-player';
import botAnimation from '../assets/botAnimation.json'; // adjust the path if needed

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';

const Register = () => {
  const getPasswordStrength = (password: string): 'Weak' | 'Medium' | 'Strong' | '' => {
    if (!password) return '';
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[@$!%*#?&]/.test(password)) score++;

    if (score <= 2) return 'Weak';
    if (score <= 4) return 'Medium';
    return 'Strong';
  };

  const isStrongPassword = (password: string): boolean => {
    const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*#?&])[A-Za-z\d@$!%*#?&]{8,}$/;
    return regex.test(password);
  };

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [role, setRole] = useState('');
  const [passwordStrength, setPasswordStrength] = useState('');
  const [formErrors, setFormErrors] = useState<{ [key: string]: boolean }>({});

  const navigate = useNavigate();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();

    const errors: { [key: string]: boolean } = {};
    if (!firstName) errors.firstName = true;
    if (!lastName) errors.lastName = true;
    if (!email) errors.email = true;
    if (!password) {
      errors.password = true;
    } else if (!isStrongPassword(password)) {
      alert('Password must be at least 8 characters long and include uppercase, lowercase, a number, and a special character.');
      errors.password = true;
    }
    
    if (password !== confirmPassword) {
      alert('Passwords do not match.');
      errors.confirmPassword = true;
    }
    
    if (!role) errors.role = true;

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    try {
      await api.post(`/register?email=${email}&password=${password}&role=${role}&first_name=${firstName}&last_name=${lastName}`);
      alert('Registration successful!');
      navigate('/');
    } catch (err: any) {
      const errorMsg = err?.response?.data?.detail;
      if (errorMsg === 'User already exists') {
        alert('A user with this email already exists. Please login or use a different email.');
      } else {
        alert('Registration failed. Please try again.');
      }
      console.error('Registration error:', err);
    }
  };

  const inputClass = (hasError: boolean) =>
    `w-full px-4 py-2 mt-1 border ${hasError ? 'border-red-500' : 'border-gray-300'} rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400`;

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-100 via-white to-purple-100">
      {/* Left side: Welcome Message */}
      <div className="w-1/2 relative flex flex-col justify-center items-start p-12 overflow-hidden">
        {/* Background Bot Animation */}
        <div className="absolute inset-0 z-0 opacity-20">
          <Player autoplay loop src={botAnimation} style={{ height: '100%', width: '100%' }} />
        </div>

        {/* Foreground Welcome Text */}
        <div className="relative z-10">
          <h1 className="text-4xl md:text-5xl font-bold text-blue-800 mb-4">
            Hi, I am Jeny,
            <br /> your Teaching Assistant.
          </h1>
          <p className="text-lg text-gray-700 mt-4 leading-relaxed">
            You can ask me about your <strong>grades</strong>, <strong>assignments</strong>,
            <br /> and anything about your <strong>coursework</strong>.
          </p>
        </div>
      </div>

      {/* Right side: Register Form */}
      <div className="w-1/2 flex justify-center items-center bg-white rounded-l-3xl shadow-2xl animate-fade-in">
        <div className="w-full max-w-md p-10">
          <h2 className="text-3xl font-extrabold text-center text-blue-700 mb-6">Create an Account</h2>
          <p className="text-center text-gray-500 mb-6">Sign up to get started</p>

          <form className="space-y-5" onSubmit={handleRegister}>
            {/* First Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                First Name <span className="text-xs text-gray-500">(As per government ID)</span>
              </label>
              <input
                type="text"
                placeholder="Enter your first name"
                value={firstName}
                onChange={e => {
                  setFirstName(e.target.value);
                  setFormErrors({ ...formErrors, firstName: false });
                }}
                className={inputClass(formErrors.firstName)}
              />
            </div>

            {/* Last Name */}
            <div>
              <label className="block text-sm font-medium text-gray-700">
                Last Name <span className="text-xs text-gray-500">(As per government ID)</span>
              </label>
              <input
                type="text"
                placeholder="Enter your last name"
                value={lastName}
                onChange={e => {
                  setLastName(e.target.value);
                  setFormErrors({ ...formErrors, lastName: false });
                }}
                className={inputClass(formErrors.lastName)}
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={e => {
                  setEmail(e.target.value);
                  setFormErrors({ ...formErrors, email: false });
                }}
                className={inputClass(formErrors.email)}
              />
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={e => {
                  const val = e.target.value;
                  setPassword(val);
                  setFormErrors({ ...formErrors, password: false });
                  setPasswordStrength(getPasswordStrength(val));
                }}
                className={inputClass(formErrors.password)}
              />
              {/* Strength Meter */}
              {passwordStrength && (
                <div className="mt-1 text-sm font-medium">
                  <span>Password strength: </span>
                  <span
                    className={`${
                      passwordStrength === 'Weak'
                        ? 'text-red-500'
                        : passwordStrength === 'Medium'
                        ? 'text-yellow-600'
                        : 'text-green-600'
                    }`}
                  >
                    {passwordStrength}
                  </span>
                  <div className="w-full h-2 mt-1 bg-gray-200 rounded">
                    <div
                      className={`h-full rounded transition-all duration-300 ${
                        passwordStrength === 'Weak'
                          ? 'bg-red-400 w-1/4'
                          : passwordStrength === 'Medium'
                          ? 'bg-yellow-500 w-2/4'
                          : 'bg-green-500 w-full'
                      }`}
                    ></div>
                  </div>
                </div>
              )}
            </div>
            {/* ✅ Confirm Password */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Confirm Password</label>
              <input
                type="password"
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={e => {
                  setConfirmPassword(e.target.value);
                  setFormErrors({ ...formErrors, confirmPassword: false });
                }}
                className={inputClass(formErrors.confirmPassword)}
              />
            </div>

            {/* Role */}
            <div>
              <label className="block text-sm font-medium text-gray-700">Role</label>
              <select
                value={role}
                onChange={e => {
                  setRole(e.target.value);
                  setFormErrors({ ...formErrors, role: false });
                }}
                className={inputClass(formErrors.role)}
              >
                <option value="" disabled>
                  Select Option
                </option>
                <option value="professor">Professor</option>
                <option value="student">Student</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-md transition duration-200"
            >
              Register
            </button>
          </form>

          <p className="text-sm text-center mt-6 text-gray-600">
            Already have an account?{' '}
            <Link to="/" className="text-blue-600 font-medium hover:underline">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Register;
