import React, { useEffect, useState } from "react";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Navbar2 from "../../components/Navbar2";
import { useNavigate } from "react-router-dom";

const API_BASE = "http://localhost:8080";

export default function TripMembers() {
  const navigate = useNavigate();
  const [members, setMembers] = useState([]);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("EDITOR");
  const [search, setSearch] = useState("");

  const tripId = localStorage.getItem("tripId");
  const token = localStorage.getItem("token");
  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  useEffect(() => {
    if (!tripId) {
      toast.error("Trip not selected. Redirecting...");
      setTimeout(() => navigate("/trips"), 2000);
      return;
    }
    fetchMembers();
  }, [tripId]);

  const fetchMembers = async () => {
    try {
      const res = await axios.get(`${API_BASE}/trips/${tripId}/members`, { headers: authHeaders });
      setMembers(Array.isArray(res.data.members) ? res.data.members : []);
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data || "Failed to load members list");
    }
  };

  const handleInvite = async (e) => {
    e.preventDefault();
    if (!email.trim()) return toast.error("Please enter an email address.");

    try {
      await axios.post(
        `${API_BASE}/trips/${tripId}/members/invite?role=${role}`,
        { userEmail: email.trim() },
        { headers: { ...authHeaders, "Content-Type": "application/json" } }
      );

      toast.success("Invitation sent successfully!");
      setEmail("");
      fetchMembers();
    } catch (err) {
      console.error(err.response || err);
      toast.error(err.response?.data?.message || "Failed to invite member");
    }
  };

  const handleRemove = async (memberId) => {
    if (!window.confirm("Are you sure you want to remove this member?")) return;
    try {
      await axios.delete(`${API_BASE}/trips/${tripId}/members/${memberId}`, { headers: authHeaders });
      toast.success("Member removed successfully.");
      fetchMembers();
    } catch (err) {
      console.error(err);
      toast.error(err.response?.data?.message || "Failed to remove member");
    }
  };

  const filteredMembers = members.filter((m) => {
    const name = m.user?.name || "";
    const email = m.user?.email || "";
    return name.toLowerCase().includes(search.toLowerCase()) || email.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-white to-green-100">
      <Navbar2 />
      <ToastContainer position="top-right" />

      <div className="max-w-6xl mx-auto p-6 mt-20">
        <h2 className="text-3xl font-bold text-green-800 mb-6 text-center">Trip Members Dashboard</h2>

        {/* Invite Form */}
        <div className="bg-white border border-green-200 p-6 rounded-2xl shadow-md mb-6 hover:shadow-lg transition">
          <h3 className="text-xl font-semibold text-green-800 mb-3">Invite a Member</h3>
          <form onSubmit={handleInvite} className="flex flex-col md:flex-row gap-3 items-center">
            <input
              type="email"
              placeholder="Enter user email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="p-3 border rounded-xl border-green-300 flex-1 focus:outline-none focus:ring-2 focus:ring-green-400"
              required
            />
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="p-3 border rounded-xl border-green-300 focus:outline-none focus:ring-2 focus:ring-green-400 bg-green-50"
            >
              <option value="OWNER">Owner</option>
              <option value="EDITOR">Editor</option>
              <option value="VIEWER">Viewer</option>
            </select>
            <button
              type="submit"
              className="bg-green-600 text-white px-6 py-3 rounded-xl hover:bg-green-700 transition font-semibold shadow-sm"
            >
              Invite
            </button>
          </form>
        </div>

        {/* Search */}
        <div className="mb-4">
          <input
            type="text"
            placeholder="Search members..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="p-3 w-full md:w-1/2 border rounded-xl border-green-300 focus:outline-none focus:ring-2 focus:ring-green-400 bg-green-50"
          />
        </div>

        {/* Members List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredMembers.length === 0 ? (
            <div className="col-span-full text-green-700 text-lg text-center py-8 bg-green-50 border border-green-200 rounded-xl">
              No members found.
            </div>
          ) : (
            filteredMembers.map((member) => {
              const name = member.user?.name || "Unknown";
              const email = member.user?.email || "N/A";
              const role = member.role || "VIEWER";

              return (
                <div
                  key={member.id}
                  className="bg-white p-5 border border-green-200 rounded-2xl shadow hover:shadow-xl transition transform hover:-translate-y-1"
                >
                  <div>
                    <h4 className="text-lg font-semibold text-green-800">{name}</h4>
                    <p className="text-green-700 text-sm mt-1">Role: {role}</p>
                    <p className="text-green-700 text-sm mt-1">Email: {email}</p>
                  </div>
                  <button
                    onClick={() => handleRemove(member.id)}
                    className="mt-4 bg-red-500 text-white py-2 px-4 rounded-xl hover:bg-red-600 transition text-sm font-semibold"
                  >
                    Remove
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
