// Top of your file
import { Player } from '@lottiefiles/react-lottie-player';
import botAnimation from '../assets/botAnimation.json'; // adjust the path if needed

import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../api';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const formData = new URLSearchParams();
      formData.append('username', email);
      formData.append('password', password);
  
      const res = await api.post('/login', formData, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      });
  
      localStorage.setItem('token', res.data.access_token);
      localStorage.setItem('user', JSON.stringify(res.data.user));
      navigate('/dashboard'); // 🔄 directly redirect without alert
    } catch (err) {
      alert('Login failed.');
      console.error(err);
    }
  };
  

  return (
    <div className="flex min-h-screen bg-gradient-to-br from-blue-100 via-white to-purple-100">
      {/* Left side: Welcome Message */}
      <div className="w-1/2 relative flex flex-col justify-center items-start p-12 overflow-hidden">
      {/* Background Bot Animation */}
      <div className="absolute inset-0 z-0 opacity-20">
        <Player
          autoplay
          loop
          src={botAnimation}
          style={{ height: '100%', width: '100%' }}
        />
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


      {/* Right side: Login Form */}
      <div className="w-1/2 flex justify-center items-center bg-white rounded-l-3xl shadow-2xl animate-fade-in">
        <div className="w-full max-w-md p-10">
          <h2 className="text-3xl font-extrabold text-center text-blue-700 mb-6">Welcome Back</h2>
          <p className="text-center text-gray-500 mb-6">Sign in to continue</p>
          <form className="space-y-5" onSubmit={handleLogin}>
            <div>
              <label className="block text-sm font-medium text-gray-700">Email</label>
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-4 py-2 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700">Password</label>
              <input
                type="password"
                placeholder="Enter your password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-4 py-2 mt-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-400"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-md transition duration-200"
            >
              Sign In
            </button>
          </form>

          <p className="text-sm text-center mt-6 text-gray-600">
            Don’t have an account?{' '}
            <Link to="/register" className="text-blue-600 font-medium hover:underline">
              Register
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
