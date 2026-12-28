const { withXcodeProject } = require('expo/config-plugins');
const fs = require('node:fs'),
  path = require('node:path');
module.exports = (config) =>
  withXcodeProject(config, (c) => {
    const project = c.modResults,
      name = 'JournalWidget',
      root = c.modRequest.platformProjectRoot;
    const id = c.ios?.bundleIdentifier;
    if (!id) throw Error('Set the iOS app bundle ID before generating the widget.');
    fs.cpSync(path.join(__dirname, name), path.join(root, name), { recursive: true });
    if (project.pbxTargetByName(name)) return c;
    const objects = project.hash.project.objects;
    objects.PBXTargetDependency ??= {};
    objects.PBXContainerItemProxy ??= {};
    const target = project.addTarget(name, 'app_extension', name, id + '.widget');
    project.addBuildPhase([], 'PBXSourcesBuildPhase', 'Sources', target.uuid);
    project.addBuildPhase([], 'PBXFrameworksBuildPhase', 'Frameworks', target.uuid);
    project.addBuildPhase([], 'PBXResourcesBuildPhase', 'Resources', target.uuid);
    const group = project.addPbxGroup([], name, name);
    project.addToPbxGroup(group.uuid, project.getFirstProject().firstProject.mainGroup);
    project.addSourceFile(name + '.swift', { target: target.uuid }, group.uuid);
    const configs =
      objects.XCConfigurationList[target.pbxNativeTarget.buildConfigurationList]
        .buildConfigurations;
    for (const { value } of configs) {
      const settings = objects.XCBuildConfiguration[value].buildSettings;
      Object.assign(settings, {
        SWIFT_VERSION: '5.0',
        IPHONEOS_DEPLOYMENT_TARGET: '17.0',
        TARGETED_DEVICE_FAMILY: '"1,2"',
        APPLICATION_EXTENSION_API_ONLY: 'YES',
        MARKETING_VERSION: c.version || '1.0.0',
        CURRENT_PROJECT_VERSION: c.ios.buildNumber || '1',
        CODE_SIGN_STYLE: 'Automatic',
      });
    }
    return c;
  });
