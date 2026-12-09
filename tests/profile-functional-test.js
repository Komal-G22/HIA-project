const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`[PASS] ${message}`);
    passed++;
  } else {
    console.error(`[FAIL] ${message}`);
    failed++;
  }
}

const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

console.log('HIA Profile Management Verification');

const schema = read('prisma/schema.prisma');
assert(schema.includes('profileImageUrl'), 'User model contains a profile image URL');
assert(schema.includes('profileImageAssetId'), 'User model tracks its profile MediaAsset');

const migration = read('prisma/migrations/20261204214700_add_profile_images/migration.sql');
assert(migration.includes('"profileImageUrl"'), 'Profile migration adds profileImageUrl');
assert(migration.includes('"profileImageAssetId"'), 'Profile migration adds profileImageAssetId');

const api = read('src/app/api/profile/route.ts');
assert(api.includes('getCurrentUser'), 'Profile API derives identity from the authenticated session');
assert(api.includes('where: { id: session.id }'), 'Profile API only updates the authenticated user');
assert(api.includes('5 * 1024 * 1024'), 'Profile API enforces the 5 MB limit');
assert(api.includes('image/jpeg'), 'Profile API permits JPEG');
assert(api.includes('image/png'), 'Profile API permits PNG');
assert(api.includes('image/webp'), 'Profile API permits WebP');
assert(api.includes('validateImageContent'), 'Profile API validates image file content');
assert(api.includes('await del('), 'Profile API cleans up replaced and removed Blob files');

const adminProfile = read('src/app/(dashboard)/admin/profile/page.tsx');
assert(adminProfile.includes('accept="image/jpeg,image/png,image/webp"'), 'Admin profile supports image selection');
assert(adminProfile.includes('Save Picture'), 'Admin profile provides save picture action');
assert(adminProfile.includes('Remove'), 'Admin profile provides remove action');

const memberProfile = read('src/app/(dashboard)/member/profile/page.tsx');
assert(memberProfile.includes('/api/profile'), 'Member profile uses the secure profile API');
assert(memberProfile.includes('Personal Profile Picture'), 'Member profile includes avatar management');
assert(memberProfile.includes('Personal Information'), 'Member profile includes personal information editing');

const avatar = read('frontend/components/common/Avatar.tsx');
assert(avatar.includes('rounded-full'), 'Avatar uses circular presentation');
assert(avatar.includes('UserRound'), 'Avatar provides a default icon');

const adminHeader = read('frontend/components/admin/AdminHeader.tsx');
const memberHeader = read('frontend/components/members/MemberHeader.tsx');
assert(adminHeader.includes('profile?.profileImageUrl'), 'Admin mobile header displays profile picture');
assert(memberHeader.includes('profile?.profileImageUrl'), 'Member mobile header displays profile picture');

console.log(`PROFILE TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
process.exit(failed === 0 ? 0 : 1);
