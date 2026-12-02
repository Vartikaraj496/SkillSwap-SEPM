/**
 * SkillSwap - Smart Skill Matching Engine
 * Compares what a student wants to learn vs what peers teach,
 * prioritizing two-way mutual skill exchanges with transparent reasons.
 */
(function (window) {
  'use strict';

  function normalizeSkill(s) {
    return (s || '').trim().toLowerCase();
  }

  function intersectSkills(listA, listB) {
    const mapB = new Map();
    (listB || []).forEach(item => {
      const key = normalizeSkill(item);
      if (key) mapB.set(key, item.trim());
    });
    const matches = [];
    const seen = new Set();
    (listA || []).forEach(item => {
      const key = normalizeSkill(item);
      if (key && mapB.has(key) && !seen.has(key)) {
        seen.add(key);
        matches.push(item.trim());
      }
    });
    return matches;
  }

  /**
   * Compute compatibility between currentUser and candidateUser.
   * Returns { score, isMutual, tier, theyTeachYouWant, youTeachTheyWant, reason, badgeLabel }
   */
  function computeMatch(currentUser, candidateUser) {
    if (!currentUser || !candidateUser || currentUser.id === candidateUser.id) {
      return {
        score: 0,
        isMutual: false,
        tier: 'none',
        theyTeachYouWant: [],
        youTeachTheyWant: [],
        reason: '',
        badgeLabel: ''
      };
    }

    const myLearn = currentUser.learnSkills || [];
    const myTeach = currentUser.teachSkills || [];
    const theirTeach = candidateUser.teachSkills || [];
    const theirLearn = candidateUser.learnSkills || [];

    // Skills candidate teaches that currentUser wants to learn
    const theyTeachYouWant = intersectSkills(myLearn, theirTeach);
    // Skills currentUser teaches that candidate wants to learn
    const youTeachTheyWant = intersectSkills(myTeach, theirLearn);

    const isMutual = theyTeachYouWant.length > 0 && youTeachTheyWant.length > 0;
    const isDirect = theyTeachYouWant.length > 0 && youTeachTheyWant.length === 0;
    const isReverse = theyTeachYouWant.length === 0 && youTeachTheyWant.length > 0;

    let score = 0;
    let tier = 'explore';
    let reason = '';
    let badgeLabel = '';

    if (isMutual) {
      tier = 'mutual';
      const learnCoverage = myLearn.length > 0 ? theyTeachYouWant.length / myLearn.length : 0.5;
      const teachCoverage = theirLearn.length > 0 ? youTeachTheyWant.length / theirLearn.length : 0.5;
      const depthBonus = Math.min(14, (theyTeachYouWant.length + youTeachTheyWant.length - 2) * 4);
      const rawScore = 80 + Math.round((learnCoverage + teachCoverage) * 7) + depthBonus;
      score = Math.min(99, Math.max(82, rawScore));
      badgeLabel = 'Mutual Swap';
      const wantStr = theyTeachYouWant.slice(0, 2).join(', ');
      const offerStr = youTeachTheyWant.slice(0, 2).join(', ');
      reason = `Mutual match! ${candidateUser.fullName.split(' ')[0]} teaches ${wantStr} and wants to learn ${offerStr} from you.`;
    } else if (isDirect) {
      tier = 'direct';
      const coverage = myLearn.length > 0 ? theyTeachYouWant.length / myLearn.length : 0.4;
      score = Math.min(79, 58 + Math.round(coverage * 15) + Math.min(6, (theyTeachYouWant.length - 1) * 3));
      badgeLabel = 'Teaches Your Goal';
      reason = `Teaches ${theyTeachYouWant.join(', ')}, which ${theyTeachYouWant.length > 1 ? 'are' : 'is'} on your learning list.`;
    } else if (isReverse) {
      tier = 'reverse';
      score = Math.min(54, 38 + Math.min(12, youTeachTheyWant.length * 5));
      badgeLabel = 'Seeks Your Skill';
      reason = `Wants to learn ${youTeachTheyWant.join(', ')}, a skill you can teach!`;
    } else {
      // Check category affinity
      const { categorizeSkill } = window.SkillSwapStorage;
      const myCats = new Set(myLearn.map(categorizeSkill));
      const theirCats = new Set(theirTeach.map(categorizeSkill));
      let sharedCats = 0;
      myCats.forEach(c => { if (theirCats.has(c)) sharedCats++; });
      score = sharedCats > 0 ? Math.min(34, 20 + sharedCats * 6) : 12;
      tier = 'explore';
      badgeLabel = sharedCats > 0 ? 'Related Field' : 'Community Peer';
      reason = sharedCats > 0
        ? 'Shares overlapping learning categories with your interests.'
        : 'Active student peer open to collaborative skill sharing.';
    }

    return {
      score,
      isMutual,
      tier,
      theyTeachYouWant,
      youTeachTheyWant,
      reason,
      badgeLabel
    };
  }

  /**
   * Return ranked list of student matches for currentUser.
   */
  function getRankedMatches(currentUser, options) {
    const opts = options || {};
    const { getStudents } = window.SkillSwapStorage;
    const students = getStudents().filter(s => !currentUser || s.id !== currentUser.id);

    const results = students.map(student => {
      const match = currentUser ? computeMatch(currentUser, student) : {
        score: 0,
        isMutual: false,
        tier: 'explore',
        theyTeachYouWant: [],
        youTeachTheyWant: [],
        reason: 'Sign in to see your personalized compatibility score.',
        badgeLabel: ''
      };
      return { student, match };
    });

    results.sort((a, b) => {
      if (b.match.score !== a.match.score) return b.match.score - a.match.score;
      return (b.student.joinedAt || 0) - (a.student.joinedAt || 0);
    });

    if (opts.onlyRelevant) {
      return results.filter(r => r.match.theyTeachYouWant.length > 0 || r.match.youTeachTheyWant.length > 0);
    }
    if (opts.limit && opts.limit > 0) {
      return results.slice(0, opts.limit);
    }
    return results;
  }

  /**
   * Trigger "new match found" notifications when a user registers or updates skills.
   */
  function detectAndNotifyMatches(user) {
    if (!user || user.role === 'admin') return 0;
    const { getStudents } = window.SkillSwapStorage;
    const notifApi = window.SkillSwapNotifications;
    if (!notifApi) return 0;

    const peers = getStudents().filter(s => s.id !== user.id);
    const existingNotifs = notifApi.getUserNotifications(user.id);
    let createdCount = 0;

    peers.forEach(peer => {
      const match = computeMatch(user, peer);
      if (match.isMutual || match.score >= 70) {
        // Notify current user if not already notified about this peer recently
        const alreadyForUser = existingNotifs.some(
          n => n.type === 'new_match' && n.meta && n.meta.peerId === peer.id
        );
        if (!alreadyForUser && createdCount < 3) {
          notifApi.createNotification({
            userId: user.id,
            type: 'new_match',
            title: `${match.score}% ${match.isMutual ? 'Mutual ' : ''}Match Found`,
            message: `${peer.fullName} (${peer.college}): ${match.reason}`,
            link: `explore.html?search=${encodeURIComponent(peer.fullName)}`,
            meta: { peerId: peer.id }
          });
          createdCount++;
        }

        // Also notify the peer if it's a mutual swap
        if (match.isMutual) {
          const peerNotifs = notifApi.getUserNotifications(peer.id);
          const alreadyForPeer = peerNotifs.some(
            n => n.type === 'new_match' && n.meta && n.meta.peerId === user.id
          );
          if (!alreadyForPeer) {
            const reverseMatch = computeMatch(peer, user);
            notifApi.createNotification({
              userId: peer.id,
              type: 'new_match',
              title: `${reverseMatch.score}% Mutual Match Found`,
              message: `${user.fullName} joined with skills you want to learn (${reverseMatch.theyTeachYouWant.join(', ')})!`,
              link: `explore.html?search=${encodeURIComponent(user.fullName)}`,
              meta: { peerId: user.id }
            });
          }
        }
      }
    });

    return createdCount;
  }

  window.SkillSwapMatching = {
    computeMatch,
    getRankedMatches,
    detectAndNotifyMatches,
    intersectSkills
  };
})(window);
