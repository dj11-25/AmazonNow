const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6 },
    persona: {
      type: String,
      enum: ['single_professional', 'couple', 'family_of_four', 'family_of_six', 'pet_owner', 'new_parent', 'student'],
      default: 'single_professional',
    },
    familySize: { type: Number, default: 1 },
    dietaryPreferences: [{ type: String }],
    budgetPreference: { type: String, enum: ['budget', 'standard', 'premium'], default: 'standard' },
    address: {
      street: String,
      city: String,
      state: String,
      pincode: String,
    },
    avatar: { type: String, default: '' },
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
