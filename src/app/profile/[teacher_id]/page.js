"use client"
import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import axios from 'axios'
import { useDropzone } from 'react-dropzone'
import { Loader2, Save, UploadCloud, GraduationCap, X, Edit, ChevronRight } from 'lucide-react'

const qualificationsOptions = ["Btech", "Mtech", "PhD", "MSc", "BSc", "Diploma"]

export default function TeacherProfileEditor() {
  const { teacher_id } = useParams()
  const [profile, setProfile] = useState({
    name: '',
    about: '',
    qualifications: [],
    image_url: ''
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [previewImage, setPreviewImage] = useState('')
  const [editMode, setEditMode] = useState(false)

  const { getRootProps, getInputProps } = useDropzone({
    accept: {'image/*': []},
    maxFiles: 1,
    onDrop: acceptedFiles => {
      const file = acceptedFiles[0]
      setPreviewImage(URL.createObjectURL(file))
      setProfile(prev => ({...prev, image_url: file}))
    }
  })

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const response = await axios.get(`${process.env.NEXT_PUBLIC_BACKEND_URL}/teacherprofile/${teacher_id}`)
        const data = response.data.details[0]
        setProfile({
          name: data.name,
          about: data.about,
          qualifications: data.qualifications || [],
          image_url: data.image_url
        })
        setPreviewImage(data.image_url)
      } catch (err) {
        setError('Failed to load profile')
      } finally {
        setLoading(false)
      }
    }
    fetchProfile()
  }, [teacher_id])

  const handleQualificationChange = (qualification) => {
    const currentQualifications = profile.qualifications || []
    const updated = currentQualifications.includes(qualification)
      ? currentQualifications.filter(q => q !== qualification)
      : [...currentQualifications, qualification]
    setProfile(prev => ({ ...prev, qualifications: updated }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const formData = new FormData()
      formData.append('name', profile.name)
      formData.append('about', profile.about)
      formData.append('qualifications', JSON.stringify(profile.qualifications))
      
      if (profile.image_url instanceof File) {
        formData.append('image', profile.image_url)
      } else {
        formData.append('image_url', profile.image_url)
      }

      const response = await axios.patch(`${process.env.NEXT_PUBLIC_BACKEND_URL}/teacherprofile/${teacher_id}`, formData, {
        headers: {'Content-Type': 'multipart/form-data'}
      })
      setEditMode(false)
    } catch (err) {
      console.error('Error saving profile:', err)
      setError('Failed to save changes')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 flex items-center justify-center">
        <Loader2 className="h-8 w-8 text-blue-400 animate-spin" />
      </div>
    )
  }

  return (
    <div className="w-full h-screen bg-gray-900 mx-auto p-6">
      {!editMode ? (
        // View Mode
        <div className="bg-gray-900 rounded-xl shadow-lg p-8 border border-gray-800">
          <div className="flex justify-between items-start mb-8">
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <GraduationCap className="w-8 h-8 text-blue-400" />
              {profile.name}'s Profile
            </h1>
            <button
              onClick={() => setEditMode(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white rounded-lg transition-colors"
            >
              <Edit size={18} />
              Edit Profile
            </button>
          </div>

          <div className="space-y-8">
            {/* Profile Header */}
            <div className="flex items-center gap-6">
              <div className="w-40 h-40 rounded-full overflow-hidden border-4 border-gray-700">
                <img 
                  src={profile.image_url} 
                  alt={profile.name} 
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold text-white">{profile.name}</h2>
                <p className="text-gray-300">{profile.email}</p>
              </div>
            </div>

            {/* Qualifications */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-white">Qualifications</h3>
              <div className="flex flex-wrap items-center gap-2">
                {profile.qualifications.length > 0 ? (
                  profile.qualifications.map((qualification, index) => (
                    <div key={qualification} className="flex items-center">
                      <span className="px-3 py-1 bg-gray-800 text-gray-200 rounded-full text-sm">
                        {qualification}
                      </span>
                      {index < profile.qualifications.length - 1 && (
                        <ChevronRight className="mx-1 text-gray-400 w-4 h-4" />
                      )}
                    </div>
                  ))
                ) : (
                  <p className="text-gray-400">No qualifications added yet</p>
                )}
              </div>
            </div>

            {/* About Section */}
            <div className="space-y-4">
              <h3 className="text-xl font-semibold text-white">About</h3>
              <p className="text-gray-300 whitespace-pre-line">
                {profile.about}
              </p>
            </div>
          </div>
        </div>
      ) : (
        // Edit Mode
        <div className="bg-gray-900 rounded-xl shadow-lg p-8 border border-gray-800">
          <h1 className="text-3xl font-bold text-white mb-8 flex items-center gap-3">
            <GraduationCap className="w-8 h-8 text-blue-400" />
            Edit Profile
          </h1>

          <form onSubmit={handleSubmit} className="space-y-8">
            {/* Image Upload */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-300">
                Profile Image
              </label>
              <div {...getRootProps()} className="group relative cursor-pointer">
                <input {...getInputProps()} />
                <div className="w-40 h-40 rounded-full border-4 border-dashed border-gray-700 hover:border-blue-500 transition-colors flex items-center justify-center overflow-hidden">
                  {previewImage ? (
                    <>
                      <img 
                        src={previewImage} 
                        alt="Preview" 
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <UploadCloud className="w-8 h-8 text-gray-200" />
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-gray-500">
                      <UploadCloud className="w-8 h-8" />
                      <span className="text-sm">Drag or click to upload</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Name Field */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-300">
                Full Name
              </label>
              <input
                type="text"
                value={profile.name}
                onChange={(e) => setProfile({...profile, name: e.target.value})}
                className="w-full px-4 py-2 rounded-lg border border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-800 text-white"
                required
              />
            </div>

            {/* Qualifications */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-300">
                Qualifications
              </label>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {qualificationsOptions.map((qualification) => (
                  <label 
                    key={qualification}
                    className="flex items-center space-x-3 p-3 border rounded-lg hover:border-blue-500 cursor-pointer border-gray-700 bg-gray-800"
                  >
                    <input
                      type="checkbox"
                      checked={profile.qualifications?.includes(qualification) ?? false}
                      onChange={() => handleQualificationChange(qualification)}
                      className="h-5 w-5 text-blue-400 rounded border-gray-600 focus:ring-blue-500 bg-gray-700"
                    />
                    <span className="text-gray-300">{qualification}</span>
                  </label>
                ))}
              </div>
            </div>

            {/* About Section */}
            <div className="space-y-4">
              <label className="block text-sm font-medium text-gray-300">
                About Yourself
              </label>
              <textarea
                value={profile.about}
                onChange={(e) => setProfile({...profile, about: e.target.value})}
                rows={6}
                className="w-full px-4 py-2 rounded-lg border border-gray-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none bg-gray-800 text-white"
                maxLength={500}
              />
              <p className="text-sm text-gray-400 text-right">
                {profile.about.length}/500 characters
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="p-4 bg-red-900/20 text-red-400 rounded-lg flex items-center gap-3">
                <X className="w-5 h-5" />
                {error}
              </div>
            )}

            {/* Action Buttons */}
            <div className="flex justify-end gap-4">
              <button
                type="button"
                onClick={() => setEditMode(false)}
                className="px-6 py-3 rounded-lg font-medium transition-colors text-gray-300 hover:bg-gray-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="bg-blue-700 hover:bg-blue-800 text-white px-6 py-3 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {saving ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-5 h-5" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}