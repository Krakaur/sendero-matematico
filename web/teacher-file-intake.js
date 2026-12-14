import {SCHEMA, validateReport, mergeSessions} from './core.js';
import {sessionKey} from './assignments.js';
import {mergeRounds, validateRoundReport} from './arcade.js';
import {mergeWorkshopReports} from './workshop.js';
import {MISSION_REPORT_SCHEMA, mergeMissionReports} from './mission-packets.js';
import {MULTIPLAYER_SCHEMA, validateMultiplayerReport, mergeMultiplayer} from './multiplayer-records.js';
import {panelText} from './teacher-panel-es.js';

// The caller supplies the current state after all async file reads. Only the
// derived fields are written, together, once every file has passed its validator.
export function mergeTeacherFiles(state, files, observedAt) {
  const changes = {};
  for (const {report, name} of files) {
    try {
      switch (report?.schema) {
        case 'sendero.report.v1':
        case 'sendero.report.v2':
        case SCHEMA: {
          const {sessions} = validateReport(report);
          changes.teacher = mergeSessions(changes.teacher || state.teacher || [], sessions).sessions;
          changes.teacherConfirmations ||= {...state.teacherConfirmations};
          for (const s of sessions) {
            if (s.assignment) changes.teacherConfirmations[sessionKey(s)] ||= {
              classId: s.assignment.classId, profile: s.profile, confirmedAt: observedAt, source: 'manual-file',
            };
          }
          break;
        }
        case 'sendero.round-report.v1':
          changes.teacherRounds = mergeRounds(changes.teacherRounds || state.teacherRounds, validateRoundReport(report).rounds).rounds;
          break;
        case 'sendero.workshop-report.v1':
          changes.teacherProjects = mergeWorkshopReports(changes.teacherProjects || state.teacherProjects, [report]);
          break;
        case MISSION_REPORT_SCHEMA:
          changes.teacherMissions = mergeMissionReports(changes.teacherMissions || state.teacherMissions, [report]);
          break;
        case MULTIPLAYER_SCHEMA:
          changes.teacherMultiplayer = mergeMultiplayer(changes.teacherMultiplayer || state.teacherMultiplayer || [], validateMultiplayerReport(report).multiplayer);
          break;
        default:
          throw Error(panelText.receiveError);
      }
    } catch (error) {
      throw Error(name + ' · ' + error.message);
    }
  }
  return changes;
}
