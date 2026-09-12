/**
 * Domain entity: User.
 * Không import React/axios. Chỉ typedef + helpers thuần.
 *
 * @typedef {Object} User
 * @property {string} id
 * @property {string} email
 * @property {string} fullName
 * @property {'user'|'therapist'} role
 * @property {string} createdAt
 */

/**
 * @typedef {Object} AuthSession
 * @property {User} user
 * @property {string} token
 */

/**
 * @typedef {Object} LoginCredentials
 * @property {string} email
 * @property {string} password
 */

/**
 * @typedef {Object} RegisterPayload
 * @property {string} email
 * @property {string} password
 * @property {string} fullName
 * @property {'user'|'therapist'} role
 */
