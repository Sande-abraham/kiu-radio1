import { useState, useRef } from 'react';
import { useAuth } from '../hooks/useAuth';
import { getAvatarUrl } from '../lib/utils';
import { SCHOOLS_DATA, SchoolId } from '../constants/schools';
import { User, Mail, Shield, GraduationCap, Building2, BookOpen, Save, CheckCircle2, AlertCircle, Camera, Loader2 } from 'lucide-react';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { storage } from '../firebase';

export default function Profile() {
  const { profile, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [formData, setFormData] = useState({
    displayName: profile?.displayName || '',
    school: (profile?.school as SchoolId) || '',
    department: profile?.department || '',
    registrationNumber: profile?.registrationNumber || '',
    password: profile?.password || '',
    photoURL: profile?.photoURL || ''
  });
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;

    try {
      setUploading(true);
      setUploadProgress(0);
      const storageRef = ref(storage, `profiles/${profile.uid}/${Date.now()}_${file.name}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on('state_changed', 
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(progress);
        },
        (error) => {
          console.error('Upload error:', error);
          setMessage({ type: 'error', text: 'Failed to upload photo. Check your storage rules.' });
          setUploading(false);
        },
        async () => {
          const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
          setFormData(prev => ({ ...prev, photoURL: downloadURL }));
          await updateProfile({ photoURL: downloadURL });
          setMessage({ type: 'success', text: 'Profile picture updated!' });
          setUploading(false);
          setTimeout(() => setMessage(null), 3000);
        }
      );
    } catch (error) {
      console.error('Upload error:', error);
      setMessage({ type: 'error', text: 'Failed to upload photo.' });
      setUploading(false);
    }
  };

  const handleSave = async () => {
    try {
      await updateProfile(formData);
      setMessage({ type: 'success', text: 'Profile updated successfully!' });
      setIsEditing(false);
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to update profile.' });
    }
  };

  if (!profile) return null;

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white">My Profile</h1>
        <button 
          onClick={() => setIsEditing(!isEditing)}
          className={`px-6 py-2 rounded-xl font-bold transition-all flex items-center gap-2 ${
            isEditing ? 'bg-slate-800 text-slate-300 hover:text-white' : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-900/20'
          }`}
        >
          {isEditing ? 'Cancel' : 'Edit Profile'}
        </button>
      </div>

      {message && (
        <div className={`p-4 rounded-2xl flex items-center gap-3 animate-in fade-in slide-in-from-top-2 duration-300 ${
          message.type === 'success' ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border border-rose-500/20'
        }`}>
          {message.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          <p className="text-sm font-bold">{message.text}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* Profile Card */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 text-center space-y-4 relative overflow-hidden">
            <div className="absolute -top-12 -right-12 w-24 h-24 bg-emerald-600/10 blur-3xl rounded-full"></div>
            <div className="relative group">
              <img 
                src={getAvatarUrl(profile.uid, profile.gender, formData.photoURL || profile.photoURL)} 
                className="w-32 h-32 rounded-full mx-auto border-4 border-slate-800 shadow-2xl object-cover"
                referrerPolicy="no-referrer"
              />
              <button 
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-50"
              >
                {uploading ? (
                  <div className="flex flex-col items-center gap-1">
                    <Loader2 className="text-white animate-spin" size={20} />
                    <span className="text-[10px] text-white font-bold">{Math.round(uploadProgress)}%</span>
                  </div>
                ) : <Camera className="text-white" />}
              </button>
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handlePhotoUpload} 
                className="hidden" 
                accept="image/*"
              />
              <div className="absolute bottom-0 right-1/2 translate-x-16 bg-emerald-600 p-2 rounded-full border-4 border-slate-900 shadow-lg">
                <Shield size={16} className="text-white" />
              </div>
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">{profile.displayName}</h2>
              <p className="text-emerald-500 text-xs font-bold uppercase tracking-widest mt-1">{profile.role}</p>
            </div>
            <div className="pt-4 border-t border-slate-800 space-y-3">
              <div className="flex items-center gap-3 text-slate-400 text-sm">
                <Mail size={16} className="text-emerald-500" />
                <span className="truncate">{profile.email}</span>
              </div>
              {profile.registrationNumber && (
                <div className="flex items-center gap-3 text-slate-400 text-sm">
                  <Shield size={16} className="text-emerald-500" />
                  <span>Reg: {profile.registrationNumber}</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Details Form */}
        <div className="md:col-span-2 space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 space-y-8">
            <div className="flex items-center gap-3 text-white">
              <GraduationCap className="text-emerald-500" size={24} />
              <h2 className="text-xl font-bold">Academic Information</h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Full Name</label>
                <div className="relative">
                  <input 
                    disabled={!isEditing}
                    type="text"
                    value={formData.displayName}
                    onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all disabled:opacity-50"
                  />
                  <User className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600" size={20} />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Registration Number</label>
                <div className="relative">
                  <input 
                    disabled={true} // Reg number shouldn't be edited manually
                    type="text"
                    value={formData.registrationNumber}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all opacity-50"
                  />
                  <Shield size={20} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600" />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">School</label>
                <div className="relative">
                  <select 
                    disabled={!isEditing}
                    value={formData.school}
                    onChange={(e) => setFormData({ ...formData, school: e.target.value as SchoolId, department: '' })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all appearance-none disabled:opacity-50"
                  >
                    <option value="">Select School</option>
                    {Object.entries(SCHOOLS_DATA).map(([id, data]) => (
                      <option key={id} value={id}>{data.name}</option>
                    ))}
                  </select>
                  <Building2 className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" size={20} />
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Department</label>
                <div className="relative">
                  <select 
                    disabled={!isEditing || !formData.school}
                    value={formData.department}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all appearance-none disabled:opacity-50"
                  >
                    <option value="">Select Department</option>
                    {formData.school && Object.entries(SCHOOLS_DATA[formData.school as SchoolId].departments).map(([id, data]) => (
                      <option key={id} value={id}>{data.name}</option>
                    ))}
                  </select>
                  <BookOpen className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600 pointer-events-none" size={20} />
                </div>
              </div>
            </div>

            {isEditing && (
              <button 
                onClick={handleSave}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white py-4 rounded-2xl font-bold transition-all shadow-lg shadow-emerald-900/20 flex items-center justify-center gap-2"
              >
                <Save size={20} />
                Save Changes
              </button>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-[2.5rem] p-8 space-y-8">
            <div className="flex items-center gap-3 text-white">
              <Shield className="text-emerald-500" size={24} />
              <h2 className="text-xl font-bold">Security & Login</h2>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase tracking-widest ml-1">Password</label>
              <div className="relative">
                <input 
                  disabled={!isEditing}
                  type="text" // Keep as text so user can see what they are typing if they want, or use password type
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 rounded-2xl px-5 py-4 text-white focus:ring-2 focus:ring-emerald-500 outline-none transition-all disabled:opacity-50"
                  placeholder="Enter new password"
                />
                <Shield size={20} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-600" />
              </div>
              <p className="text-[10px] text-slate-500 ml-1">Note: Admins can view your password if you forget it.</p>
            </div>
          </div>

          <div className="bg-slate-900/50 border border-slate-800 rounded-[2.5rem] p-8">
            <div className="flex items-start gap-4">
              <div className="p-3 bg-emerald-500/10 rounded-2xl">
                <Shield className="text-emerald-500" size={24} />
              </div>
              <div className="space-y-1">
                <h3 className="text-white font-bold">Role-Based Access</h3>
                <p className="text-slate-400 text-sm leading-relaxed">
                  Your current role is <span className="text-emerald-500 font-bold uppercase">{profile.role}</span>. 
                  {profile.role === 'admin' ? (
                    " As an administrator, you have full control over the portal, including managing users, radio content, and educational resources."
                  ) : (
                    " This determines your permissions across the portal. If you need to change your role (e.g., to Lecturer), please contact a system administrator."
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
