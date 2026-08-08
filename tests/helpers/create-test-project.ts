import {
	Project,
} from "ts-morph";

/**
 * Creates an in-memory ts-morph Project for unit tests.
 *
 * The project uses an in-memory file system, so no files are written to disk.
 * Fixture source files are added to it with `project.createSourceFile`.
 *
 * @returns {Project} An isolated ts-morph Project with an in-memory file system.
 */
export function createTestProject(): Project {
	const project: Project = new Project({
		useInMemoryFileSystem: true,
	});
	return project;
}
