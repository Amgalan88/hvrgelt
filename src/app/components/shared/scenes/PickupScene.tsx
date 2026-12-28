// Figma загвараас (pkevS7RtVZSV01XMkEgtUL, 2:373) шууд авсан зураг, хөдөлгөөн. Гараар засахгүй.
import { Moving, Stage, art, withLayout, type Motion } from "./stage";

const M: Record<string, Motion> = {
  // 18:3640
  "18:3640": { style: { transformOrigin: '0% 50.562%' }, initial: { opacity: 0, scaleX: 0.015, }, animate: { opacity: [0, 0, 1, 1], scaleX: [0.015, 0.015, 1, 1], }, transition: { opacity: { duration: 4.05, times: [0, 0.4272, 0.4519, 1], ease: ["linear", "easeOut", "linear"], repeat: Infinity }, scaleX: { duration: 4.05, times: [0, 0.4272, 0.5284, 1], ease: ["linear", "easeInOut", "linear"], repeat: Infinity }, }, transformTemplate: withLayout },
  // 18:2598
  "18:2598": { style: { transformOrigin: '50% 50%' }, initial: { opacity: 0, x: 5, }, animate: { opacity: [0, 0, 1, 1], x: [5, 5, 0, 0, 4, 4], }, transition: { opacity: { duration: 4.05, times: [0, 0.4914, 0.5531, 1], ease: ["linear", "easeOut", "linear"], repeat: Infinity }, x: { duration: 4.05, times: [0, 0.4864, 0.5728, 0.8642, 0.9309, 1], ease: ["linear", "easeInOut", "linear", "easeInOut", "linear"], repeat: Infinity }, }, transformTemplate: withLayout },
  // 4:3693
  "4:3693": { style: { transformOrigin: '50% 50%' }, initial: { x: -65, }, animate: { x: [-65, -60, 36, 42, 42], }, transition: { duration: 4.05, times: [0, 0.0296, 0.4025, 0.4494, 1], ease: ["easeOut", "linear", "easeOut", "linear"], repeat: Infinity, }, transformTemplate: withLayout },
  // 18:3663
  "18:3663": { style: { transformOrigin: '97.5% 50%' }, initial: { opacity: 0, rotate: -26.565, x: 4, y: 0, }, animate: { opacity: [0, 0, 1, 1, 0, 0], rotate: [-26.565, -26.565, -26.851, -27.96, -29.008, -29.868, -30.346, -31.198, -28.743, -24.588, -20.059, -15.769, -12.035, -11.366, -8.952, -6.504, -4.631, -3.271, -2.861, -2.382, -1.949, -1.909, -1.909, -1.907, -3.774, -6.643, -9.305, -18.738, -31.92, -46.83, -55.05, -59.756, -67.87, -70.017, -70.017], x: [4, 4, 3.651, 2.539, 1.728, 1.202, 0.957, 0.203, 0, 0, 0.002, 0.062, 0.134, 0.195, 0.384, 0.614, 0.869, 1.026, 1.131, 1.386, 1.616, 1.805, 1.938, 1.984, 1.993, 1.998, 2, 2], y: [0, 0, 0.001, 0.031, 0.067, 0.097, 0.192, 0.307, 0.434, 0.513, 0.566, 0.693, 0.808, 0.903, 0.969, 0.992, 0.996, 0.999, 1, 1], }, transition: { opacity: { duration: 4.05, times: [0, 0.5185, 0.558, 0.8099, 0.8593, 1], ease: ["linear", "easeOut", "linear", "easeInOut", "linear"], repeat: Infinity }, rotate: { duration: 4.05, times: [0, 0.5185, 0.5284, 0.5407, 0.5481, 0.5531, 0.5556, 0.5654, 0.5778, 0.5901, 0.6025, 0.6148, 0.6272, 0.6296, 0.6395, 0.6519, 0.6642, 0.6765, 0.6815, 0.6889, 0.7012, 0.7062, 0.7383, 0.7506, 0.763, 0.7704, 0.7753, 0.7877, 0.8, 0.8123, 0.8198, 0.8247, 0.837, 0.8494, 1], ease: "linear", repeat: Infinity }, x: { duration: 4.05, times: [0, 0.5185, 0.5284, 0.5407, 0.5481, 0.5531, 0.5556, 0.5654, 0.5778, 0.7383, 0.7506, 0.763, 0.7704, 0.7753, 0.7877, 0.8, 0.8123, 0.8198, 0.8247, 0.837, 0.8494, 0.8617, 0.8741, 0.8815, 0.884, 0.8864, 0.8988, 1], ease: "linear", repeat: Infinity }, y: { duration: 4.05, times: [0, 0.7383, 0.7506, 0.763, 0.7704, 0.7753, 0.7877, 0.8, 0.8123, 0.8198, 0.8247, 0.837, 0.8494, 0.8617, 0.8741, 0.8815, 0.884, 0.8864, 0.8988, 1], ease: "linear", repeat: Infinity }, }, transformTemplate: withLayout },
  // 18:3664
  "18:3664": { style: { transformOrigin: '97.5% 50%' }, initial: { scaleX: 0.460367, }, animate: { scaleX: [0.460367, 0.460367, 0.455816, 0.439121, 0.424556, 0.413422, 0.407514, 0.39326, 0.406524, 0.438044, 0.481616, 0.535113, 0.595432, 0.607994, 0.658852, 0.721364, 0.778881, 0.827332, 0.843273, 0.86271, 0.8811, 0.882843, 0.882843, 0.882896, 0.856768, 0.820862, 0.791752, 0.714256, 0.653955, 0.633013, 0.639835, 0.64975, 0.67827, 0.688512, 0.688512], }, transition: { duration: 4.05, times: [0, 0.5185, 0.5284, 0.5407, 0.5481, 0.5531, 0.5556, 0.5654, 0.5778, 0.5901, 0.6025, 0.6148, 0.6272, 0.6296, 0.6395, 0.6519, 0.6642, 0.6765, 0.6815, 0.6889, 0.7012, 0.7062, 0.7383, 0.7506, 0.763, 0.7704, 0.7753, 0.7877, 0.8, 0.8123, 0.8198, 0.8247, 0.837, 0.8494, 1], ease: "linear", repeat: Infinity, }, transformTemplate: withLayout },
  // 4:3694
  "4:3694": { style: { transformOrigin: '50% 51.852%' }, initial: { opacity: 0, x: 0, y: 0, }, animate: { opacity: [0, 0, 1, 1], x: [0, 0, -0.175, -0.648, -0.896, -0.987, -1, -1.234, -2.119, -3.543, -5.382, -7.509, -9.8, -10.266, -12.128, -14.368, -16.395, -18.083, -18.636, -19.307, -19.94, -20, -20, -20.217, -20.534, -20.812, -21.698, -22.789, -24.001, -24.75, -25.247, -26.441, -27.499, -28.333, -28.859, -28.991, -29, -29], y: [0, 0, -0.074, -0.353, -0.803, -1.384, -2.056, -2.779, -2.926, -3.514, -4.222, -4.862, -5.395, -5.569, -5.781, -5.981, -6, -6, -6.072, -6.178, -6.271, -6.566, -6.93, -7.334, -7.583, -7.749, -8.147, -8.5, -8.778, -8.953, -8.997, -9, -9], }, transition: { opacity: { duration: 4.05, times: [0, 0.521, 0.558, 1], ease: ["linear", "easeOut", "linear"], repeat: Infinity }, x: { duration: 4.05, times: [0, 0.5185, 0.5284, 0.5407, 0.5481, 0.5531, 0.5556, 0.5654, 0.5778, 0.5901, 0.6025, 0.6148, 0.6272, 0.6296, 0.6395, 0.6519, 0.6642, 0.6765, 0.6815, 0.6889, 0.7012, 0.7062, 0.7506, 0.763, 0.7704, 0.7753, 0.7877, 0.8, 0.8123, 0.8198, 0.8247, 0.837, 0.8494, 0.8617, 0.8741, 0.8815, 0.884, 1], ease: "linear", repeat: Infinity }, y: { duration: 4.05, times: [0, 0.5556, 0.5654, 0.5778, 0.5901, 0.6025, 0.6148, 0.6272, 0.6296, 0.6395, 0.6519, 0.6642, 0.6765, 0.6815, 0.6889, 0.7012, 0.7062, 0.7506, 0.763, 0.7704, 0.7753, 0.7877, 0.8, 0.8123, 0.8198, 0.8247, 0.837, 0.8494, 0.8617, 0.8741, 0.8815, 0.884, 1], ease: "linear", repeat: Infinity }, }, transformTemplate: withLayout },
  // 4:3
  "4:3": { style: { transformOrigin: '50% 88.06%' }, initial: { x: -65, }, animate: { x: [-65, -60, 36, 42, 42], }, transition: { duration: 4.05, times: [0, 0.0296, 0.4025, 0.4494, 1], ease: ["easeOut", "linear", "easeOut", "linear"], repeat: Infinity, }, transformTemplate: withLayout },
  // 12:5
  "12:5": { style: { transformOrigin: '0 0', transform: 'var(--motion-layout-transform, translate(0px)) translate(calc(var(--motion-origin-x, 0) * 1%), calc(var(--motion-origin-y, 0) * 1%)) var(--motion-design-transform-inverse, matrix(0.960028, 0.279903, -0.279903, 0.960028, 0, 0)) rotate(calc(var(--motion-rotate, 0) * 1rad)) var(--motion-design-transform, matrix(0.960028, -0.279903, 0.279903, 0.960028, 0, 0)) translate(calc(var(--motion-origin-x, 0) * -1%), calc(var(--motion-origin-y, 0) * -1%))' }, initial: { '--motion-origin-x': 50, '--motion-origin-y': 5.714285, '--motion-rotate': 0, }, animate: { '--motion-rotate': [0, -0.10046, -0.095286, -0.058945, -0.001897, 0.072881, 0.165947, 0.283237, 0.460572, 0.114458, -0.163102, -0.321116, -0.345851, -0.143507, -0.0969, -0.098366, -0.065528, -0.011161, 0.06113, 0.151402, 0.264441, 0.425333, 0.16768, -0.1104, -0.141087, 0.001486, 0.094088, 0.094088], }, transition: { '--motion-rotate': { duration: 4.05, times: [0, 0.0173, 0.0346, 0.0519, 0.0691, 0.0864, 0.1037, 0.121, 0.1383, 0.1556, 0.1728, 0.1901, 0.2074, 0.2247, 0.242, 0.2593, 0.2765, 0.2938, 0.3111, 0.3284, 0.3457, 0.363, 0.3802, 0.3975, 0.4148, 0.4321, 0.4494, 1], ease: "linear", repeat: Infinity }, } },
  // 12:8
  "12:8": { style: { transformOrigin: '0 0', transform: 'var(--motion-layout-transform, translate(0px)) translate(calc(var(--motion-origin-x, 0) * 1%), calc(var(--motion-origin-y, 0) * 1%)) var(--motion-design-transform-inverse, matrix(0.999928, -0.012039, 0.012039, 0.999928, 0, 0)) rotate(calc(var(--motion-rotate, 0) * 1rad)) var(--motion-design-transform, matrix(0.999928, 0.012039, -0.012039, 0.999928, 0, 0)) translate(calc(var(--motion-origin-x, 0) * -1%), calc(var(--motion-origin-y, 0) * -1%))' }, initial: { '--motion-origin-x': 50, '--motion-origin-y': 5.555555, '--motion-rotate': 0, }, animate: { '--motion-rotate': [0, 0.324199, 0.444491, 0.506188, 0.528686, 0.516591, 0.467543, 0.368667, 0.148488, 0.729853, 1.046547, 1.098242, 0.903288, 0.306871, 0.298844, 0.431717, 0.499989, 0.527616, 0.520451, 0.477115, 0.386982, 0.199644, 0.654052, 0.968923, 0.877006, 0.622584, 0.508151, 0.508151], }, transition: { '--motion-rotate': { duration: 4.05, times: [0, 0.0173, 0.0346, 0.0519, 0.0691, 0.0864, 0.1037, 0.121, 0.1383, 0.1556, 0.1728, 0.1901, 0.2074, 0.2247, 0.242, 0.2593, 0.2765, 0.2938, 0.3111, 0.3284, 0.3457, 0.363, 0.3802, 0.3975, 0.4148, 0.4321, 0.4494, 1], ease: "linear", repeat: Infinity }, } },
  // 12:12
  "12:12": { style: { transformOrigin: '0 0', transform: 'var(--motion-layout-transform, translate(0px)) translate(calc(var(--motion-origin-x, 0) * 1%), calc(var(--motion-origin-y, 0) * 1%)) var(--motion-design-transform-inverse, matrix(0.963329, -0.268325, 0.268325, 0.963329, 0, 0)) rotate(calc(var(--motion-rotate, 0) * 1rad)) var(--motion-design-transform, matrix(0.963329, 0.268325, -0.268325, 0.963329, 0, 0)) translate(calc(var(--motion-origin-x, 0) * -1%), calc(var(--motion-origin-y, 0) * -1%))' }, initial: { '--motion-origin-x': 45.454545, '--motion-origin-y': 19.999999, '--motion-rotate': 0, }, animate: { '--motion-rotate': [0, -0.223739, -0.349204, -0.447243, -0.526789, -0.589472, -0.63349, -0.651904, -0.60906, -0.8941, -0.983436, -0.886926, -0.632689, -0.17367, -0.201944, -0.333351, -0.43446, -0.516455, -0.581581, -0.628517, -0.651423, -0.624977, -0.862082, -0.941508, -0.79462, -0.637839, -0.602239, -0.602239], }, transition: { '--motion-rotate': { duration: 4.05, times: [0, 0.0173, 0.0346, 0.0519, 0.0691, 0.0864, 0.1037, 0.121, 0.1383, 0.1556, 0.1728, 0.1901, 0.2074, 0.2247, 0.242, 0.2593, 0.2765, 0.2938, 0.3111, 0.3284, 0.3457, 0.363, 0.3802, 0.3975, 0.4148, 0.4321, 0.4494, 1], ease: "linear", repeat: Infinity }, } },
  // 12:82
  "12:82": { style: { transformOrigin: '0 0', transform: 'var(--motion-layout-transform, translate(0px)) translate(calc(var(--motion-origin-x, 0) * 1%), calc(var(--motion-origin-y, 0) * 1%)) var(--motion-design-transform-inverse, matrix(0.998514, 0.054495, -0.054495, 0.998514, 0, 0)) rotate(calc(var(--motion-rotate, 0) * 1rad)) var(--motion-design-transform, matrix(0.998514, -0.054495, 0.054495, 0.998514, 0, 0)) translate(calc(var(--motion-origin-x, 0) * -1%), calc(var(--motion-origin-y, 0) * -1%))' }, initial: { '--motion-origin-x': 50, '--motion-origin-y': 5.714285, '--motion-rotate': 0, }, animate: { '--motion-rotate': [0, 0.140606, 0.067017, -0.289404, -0.497113, -0.583043, -0.508381, -0.301626, -0.332643, -0.311803, -0.265938, -0.201146, -0.11881, -0.016638, 0.116765, 0.155037, -0.250243, -0.474412, -0.579242, -0.532616, -0.284113, -0.332707, -0.316553, -0.2753, -0.249989, -0.266279, -0.28574, -0.28574], }, transition: { '--motion-rotate': { duration: 4.05, times: [0, 0.0173, 0.0346, 0.0519, 0.0691, 0.0864, 0.1037, 0.121, 0.1383, 0.1556, 0.1728, 0.1901, 0.2074, 0.2247, 0.242, 0.2593, 0.2765, 0.2938, 0.3111, 0.3284, 0.3457, 0.363, 0.3802, 0.3975, 0.4148, 0.4321, 0.4494, 1], ease: "linear", repeat: Infinity }, } },
  // 12:85
  "12:85": { style: { transformOrigin: '0 0', transform: 'var(--motion-layout-transform, translate(0px)) translate(calc(var(--motion-origin-x, 0) * 1%), calc(var(--motion-origin-y, 0) * 1%)) var(--motion-design-transform-inverse, matrix(0.908593, -0.417683, 0.417683, 0.908593, 0, 0)) rotate(calc(var(--motion-rotate, 0) * 1rad)) var(--motion-design-transform, matrix(0.908593, 0.417683, -0.417683, 0.908593, 0, 0)) translate(calc(var(--motion-origin-x, 0) * -1%), calc(var(--motion-origin-y, 0) * -1%))' }, initial: { '--motion-origin-x': 50, '--motion-origin-y': 5.555555, '--motion-rotate': 0, }, animate: { '--motion-rotate': [0, -0.146466, 0.037365, 0.529155, 0.686823, 0.599912, 0.234209, -0.222642, -0.03322, 0.057558, 0.101326, 0.108869, 0.08164, 0.013887, -0.117948, -0.109597, 0.484966, 0.679493, 0.627424, 0.310164, -0.275082, -0.051671, 0.047913, 0.096499, 0.106805, 0.101173, 0.089296, 0.089296], }, transition: { '--motion-rotate': { duration: 4.05, times: [0, 0.0173, 0.0346, 0.0519, 0.0691, 0.0864, 0.1037, 0.121, 0.1383, 0.1556, 0.1728, 0.1901, 0.2074, 0.2247, 0.242, 0.2593, 0.2765, 0.2938, 0.3111, 0.3284, 0.3457, 0.363, 0.3802, 0.3975, 0.4148, 0.4321, 0.4494, 1], ease: "linear", repeat: Infinity }, } },
  // 12:89
  "12:89": { style: { transformOrigin: '0 0', transform: 'var(--motion-layout-transform, translate(0px)) translate(calc(var(--motion-origin-x, 0) * 1%), calc(var(--motion-origin-y, 0) * 1%)) var(--motion-design-transform-inverse, matrix(0.930004, 0.367549, -0.367549, 0.930004, 0, 0)) rotate(calc(var(--motion-rotate, 0) * 1rad)) var(--motion-design-transform, matrix(0.930004, -0.367549, 0.367549, 0.930004, 0, 0)) translate(calc(var(--motion-origin-x, 0) * -1%), calc(var(--motion-origin-y, 0) * -1%))' }, initial: { '--motion-origin-x': 45.454545, '--motion-origin-y': 19.999999, '--motion-rotate': 0, }, animate: { '--motion-rotate': [0, 0.00586, -0.124907, -0.322298, -0.300935, -0.111839, 0.233821, 0.524268, 0.365863, 0.254245, 0.164612, 0.092277, 0.03717, 0.002751, 0.001184, -0.055746, -0.309975, -0.31488, -0.148173, 0.172662, 0.559196, 0.384378, 0.26864, 0.178801, 0.143184, 0.165106, 0.196444, 0.196444], }, transition: { '--motion-rotate': { duration: 4.05, times: [0, 0.0173, 0.0346, 0.0519, 0.0691, 0.0864, 0.1037, 0.121, 0.1383, 0.1556, 0.1728, 0.1901, 0.2074, 0.2247, 0.242, 0.2593, 0.2765, 0.2938, 0.3111, 0.3284, 0.3457, 0.363, 0.3802, 0.3975, 0.4148, 0.4321, 0.4494, 1], ease: "linear", repeat: Infinity }, } },
  // 12:2
  "12:2": { style: { transformOrigin: '43.519% 53.731%' }, initial: { rotate: 0, y: 0, }, animate: { rotate: [0, 0, 0.312, 1, 1.688, 2, 1.623, 1.481, 0.834, 0.148, 0, 0.042, 0.093, 0.464, 1.202, 2.091, 2.963, 3.651, 3.989, 4, 4.091, 4.408, 4.855, 5.333, 5.51, 5.74, 5.976, 6, 6, 5.875, 5.693, 5.533, 5.025, 4.401, 3.712, 3.288, 3.008, 2.338, 1.755, 1.307, 1.046, 1, 0.996, 0.985, 0.844, 0.606, 0.5, 0.342, 0.118, 0.004, 0, 0], y: [0, 0, 0.01, 0.021, 0.104, 0.27, 0.47, 0.667, 0.822, 0.898, 0.9, 0.982, 1.267, 1.67, 2.1, 2.259, 2.466, 2.678, 2.7, 2.7, 2.632, 2.534, 2.448, 2.174, 1.837, 1.465, 1.235, 1.084, 0.723, 0.408, 0.166, 0.025, 0, 0], }, transition: { rotate: { duration: 4.05, times: [0, 0.4543, 0.4667, 0.479, 0.4914, 0.5037, 0.516, 0.5185, 0.5284, 0.5407, 0.5481, 0.5531, 0.5556, 0.5654, 0.5778, 0.5901, 0.6025, 0.6148, 0.6272, 0.6296, 0.6395, 0.6519, 0.6642, 0.6765, 0.6815, 0.6889, 0.7012, 0.7062, 0.7506, 0.763, 0.7704, 0.7753, 0.7877, 0.8, 0.8123, 0.8198, 0.8247, 0.837, 0.8494, 0.8617, 0.8741, 0.8815, 0.884, 0.8864, 0.8988, 0.9111, 0.916, 0.9235, 0.9358, 0.9481, 0.9506, 1], ease: "linear", repeat: Infinity }, y: { duration: 4.05, times: [0, 0.5481, 0.5531, 0.5556, 0.5654, 0.5778, 0.5901, 0.6025, 0.6148, 0.6272, 0.6296, 0.6395, 0.6519, 0.6642, 0.6765, 0.6815, 0.6889, 0.7012, 0.7062, 0.7506, 0.763, 0.7704, 0.7753, 0.7877, 0.8, 0.8123, 0.8198, 0.8247, 0.837, 0.8494, 0.8617, 0.8741, 0.8815, 1], ease: "linear", repeat: Infinity }, }, transformTemplate: withLayout },
  // 15:8563
  "15:8563": { style: { transformOrigin: '45.833% 16.129%' }, initial: { rotate: 5, }, animate: { rotate: [5, 14, -12, -18, 8, 14, -12, -16, -1, -7, -6.582, -5.53, -4.145, -2.73, -1.587, -1.418, -1.018, -1, -1, -1.19, -3.19, -6.987, -12.015, -17.604, -18.725, -23.164, -19.935, -15.863, -11.87, -10.382, -8.435, -6.449, -6.253, -6.253, -5.674, -4.831, -4.094, -1.747, 1.135, 4.323, 6.289, 7.592, 10.723, 13.495, 15.692, 17.097, 17.469, 17.496, 17.489, 17.396, 17.24, 17.17, 17.066, 16.92, 16.845, 16.843, 16.843], }, transition: { duration: 4.05, times: [0, 0.0494, 0.1185, 0.158, 0.2247, 0.2716, 0.3383, 0.3802, 0.4395, 0.4543, 0.4667, 0.479, 0.4914, 0.5037, 0.516, 0.5185, 0.5284, 0.5407, 0.5654, 0.5778, 0.5901, 0.6025, 0.6148, 0.6272, 0.6296, 0.6395, 0.6519, 0.6642, 0.6765, 0.6815, 0.6889, 0.7012, 0.7062, 0.7506, 0.763, 0.7704, 0.7753, 0.7877, 0.8, 0.8123, 0.8198, 0.8247, 0.837, 0.8494, 0.8617, 0.8741, 0.8815, 0.884, 0.8864, 0.8988, 0.9111, 0.916, 0.9235, 0.9358, 0.9481, 0.9506, 1], ease: ["easeInOut", "easeInOut", "easeInOut", "easeInOut", "easeInOut", "easeInOut", "easeInOut", "easeInOut", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear"], repeat: Infinity, }, transformTemplate: withLayout },
  // 15:8567
  "15:8567": { style: { transformOrigin: '50% 13.333%' }, initial: { rotate: -5, }, animate: { rotate: [-5, -9, -14, -15, -7, -8, -14, -17, -4, -7, -7, -7.006, -7.066, -7.182, -7.338, -7.523, -7.561, -7.72, -25.419, -43.642, -59.859, -65.488, -72.58, -79.557, -80.237, -80.237, -80.64, -81.221, -81.724, -83.29, -85.141, -87.097, -88.258, -89.009, -90.755, -92.244, -93.407, -94.186, -94.445, -94.469, -94.453, -94.243, -93.891, -93.733, -93.497, -93.163, -92.992, -92.987, -92.987], }, transition: { duration: 4.05, times: [0, 0.0494, 0.1185, 0.158, 0.2247, 0.2716, 0.3383, 0.3802, 0.4395, 0.4543, 0.5654, 0.5778, 0.5901, 0.6025, 0.6148, 0.6272, 0.6296, 0.6395, 0.6519, 0.6642, 0.6765, 0.6815, 0.6889, 0.7012, 0.7062, 0.7506, 0.763, 0.7704, 0.7753, 0.7877, 0.8, 0.8123, 0.8198, 0.8247, 0.837, 0.8494, 0.8617, 0.8741, 0.8815, 0.884, 0.8864, 0.8988, 0.9111, 0.916, 0.9235, 0.9358, 0.9481, 0.9506, 1], ease: ["easeInOut", "easeInOut", "easeInOut", "easeInOut", "easeInOut", "easeInOut", "easeInOut", "easeInOut", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear", "linear"], repeat: Infinity, }, transformTemplate: withLayout },
};

/** Хүргэгч үүдэнд ирж илгээмж авах */
export function PickupScene() {
  return (
    <Stage height={146} background="#e8f0e0" label="Хүргэгч үүдэнд ирж илгээмж авах">
          <div className="absolute h-[184px] left-0 overflow-clip top-[-27px] w-[340px]">
            <div className="absolute h-[184px] left-0 top-0 w-[340px]">
              <div className="absolute h-[184px] left-0 overflow-clip top-0 w-[340px]">
                <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("71430ec2006265bc")} />
                <div className="absolute inset-[41.3%_31.47%_10.87%_0]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("94bce8d144d75047")} />
                </div>
                <div className="absolute inset-[70.32%_30.59%_10.87%_0]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("40d25c9db5559960")} />
                </div>
                <div className="absolute inset-[13.59%_82.94%_11.96%_0]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("dbb20f15f77ce18e")} />
                </div>
                <div className="absolute inset-[73.37%_83.53%_13.59%_0]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("f71b0c554b2064e0")} />
                </div>
                <div className="absolute inset-[2.72%_0_10.87%_60.88%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("0224b29e737d034a")} />
                </div>
                <div className="absolute inset-[20.65%_1.18%_61.41%_90.88%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("3e43dee0e93c5598")} />
                </div>
                <div className="absolute inset-[31.52%_12.35%_16.3%_72.65%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("bb5c0fe46ddf942b")} />
                </div>
                <div className="absolute inset-[18.48%_18.24%_73.37%_78.82%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("fefbbed5adf8e588")} />
                </div>
                <div className="absolute inset-[82.61%_9.12%_10.87%_69.71%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("d30bf2c6fe6004bb")} />
                </div>
                <div className="absolute inset-[89.13%_0_0_0]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("886a0040367faccb")} />
                </div>
              </div>
            </div>
          </div>
          <Moving className="absolute h-[89px] left-[253px] top-[37px] w-[39px]" m={M["18:3640"]}>
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("061c669a59c34371")} />
          </Moving>
          <Moving className="absolute h-[79px] left-[249px] opacity-0 overflow-clip top-[46px] w-[48px]" m={M["18:2598"]}>
            <div className="absolute h-[79px] left-0 top-0 w-[48px]">
              <div className="absolute h-[79px] left-0 overflow-clip top-0 w-[48px]">
                <div className="absolute inset-[12.64%_12.29%_64.03%_64.58%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("c20880b8866018aa")} />
                </div>
                <div className="absolute inset-[65.44%_43.75%_3.16%_16.53%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("009f4c41426d571b")} />
                </div>
                <div className="absolute inset-[64.94%_30.97%_2.78%_43.06%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("d97b67253032725c")} />
                </div>
                <div className="absolute inset-[25.7%_39.37%_55.7%_36.46%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("02d376b6c505813a")} />
                </div>
                <div className="absolute inset-[36.46%_28.54%_29.51%_30.47%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("41d8cadb53fd0da1")} />
                </div>
                <div className="absolute inset-[40.21%_29.17%_27.38%_54.81%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("f406c876f777eb31")} />
                </div>
                <div className="absolute inset-[3.14%_31.24%_67.15%_21%]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("3e67ed96594560dc")} />
                </div>
              </div>
            </div>
          </Moving>
          <Moving className="absolute h-[6px] left-[129.3px] top-[134px] w-[59.4px]" m={M["4:3693"]}>
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("833933d94cea424d")} />
          </Moving>
          <Moving className="absolute h-[14px] left-[239px] opacity-0 overflow-clip top-[76px] w-[40px]" m={M["18:3663"]}>
            <Moving className="absolute h-[14px] left-0 top-0 w-[40px]" m={M["18:3664"]}>
              <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("fd4e03fd093e3fdd")} />
            </Moving>
          </Moving>
          <Moving className="absolute h-[27px] left-[245px] top-[76px] w-[30px]" m={M["4:3694"]}>
            <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("ecb18b33c19a7692")} />
          </Moving>
          <Moving className="absolute h-[120.6px] left-[117.4px] overflow-clip top-[21.4px] w-[97.2px]" m={M["4:3"]}>
            <div className="absolute flex h-[35.279px] items-center justify-center left-[29.56px] top-[60.55px] w-[26.097px]">
              <div className="flex-none transform-[matrix(0.960028350353241,_-0.27990272641181946,_0.27990272641181946,_0.960028350353241,_0,_0)]">
                <Moving className="h-[31.5px] relative w-[18px]" m={M["12:5"]}>
                  <div className="absolute h-[30.6px] left-0 top-0 w-[18px]">
                    <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("47b227de97cf5ca2")} />
                  </div>
                  <div className="absolute flex h-[32.614px] items-center justify-center left-[-0.37px] top-[24.19px] w-[18.389px]">
                    <div className="flex-none transform-[matrix(0.9999275207519531,_0.012038991786539555,_-0.012038991786539555,_0.9999275207519531,_0,_0)]">
                      <Moving className="h-[32.4px] relative w-[18px]" m={M["12:8"]}>
                        <div className="absolute h-[30.6px] left-0 top-0 w-[18px]">
                          <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("1864e233dcf502eb")} />
                        </div>
                        <div className="absolute flex h-[13.983px] items-center justify-center left-[-1.6px] top-[22.85px] w-[21.489px]">
                          <div className="flex-none transform-[matrix(0.9633285403251648,_0.26832467317581177,_-0.26832467317581177,_0.9633285403251648,_0,_0)]">
                            <Moving className="h-[9px] relative w-[19.8px]" m={M["12:12"]}>
                              <div className="absolute h-[9px] left-0 top-0 w-[19.8px]">
                                <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("3ee300ff60dfac35")} />
                              </div>
                            </Moving>
                          </div>
                        </div>
                      </Moving>
                    </div>
                  </div>
                </Moving>
              </div>
            </div>
            <div className="absolute flex h-[32.434px] items-center justify-center left-[34.12px] top-[62.51px] w-[19.69px]">
              <div className="flex-none transform-[matrix(0.9985140562057495,_-0.054494865238666534,_0.054494865238666534,_0.9985140562057495,_0,_0)]">
                <Moving className="h-[31.5px] relative w-[18px]" m={M["12:82"]}>
                  <div className="absolute h-[30.6px] left-0 top-0 w-[18px]">
                    <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("c05715a64c47222a")} />
                  </div>
                  <div className="absolute flex h-[36.957px] items-center justify-center left-[-11.96px] top-[20.71px] w-[29.888px]">
                    <div className="flex-none transform-[matrix(0.9085928797721863,_0.4176829159259796,_-0.4176829159259796,_0.9085928797721863,_0,_0)]">
                      <Moving className="h-[32.4px] relative w-[18px]" m={M["12:85"]}>
                        <div className="absolute h-[30.6px] left-0 top-0 w-[18px]">
                          <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("dfb08dc03964e551")} />
                        </div>
                        <div className="absolute flex h-[15.648px] items-center justify-center left-[-0.03px] top-[21.36px] w-[21.722px]">
                          <div className="flex-none transform-[matrix(0.9300042986869812,_-0.3675486147403717,_0.3675486147403717,_0.9300042986869812,_0,_0)]">
                            <Moving className="h-[9px] relative w-[19.8px]" m={M["12:89"]}>
                              <div className="absolute h-[9px] left-0 top-0 w-[19.8px]">
                                <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("5bdcbee70150ca34")} />
                              </div>
                            </Moving>
                          </div>
                        </div>
                      </Moving>
                    </div>
                  </div>
                </Moving>
              </div>
            </div>
            <Moving className="absolute h-[120.6px] left-0 top-0 w-[97.2px]" m={M["12:2"]}>
              <div className="absolute contents left-0 top-0">
                <div className="absolute h-[120.6px] left-0 mask-alpha mask-intersect mask-no-clip mask-no-repeat mask-size-[97.2px_75.6px] top-0 w-[97.2px]" style={{ maskImage: `url("${art("4afa75701e2718b2")}")` }}>
                  <div className="absolute h-[120.6px] left-0 overflow-clip top-0 w-[97.2px]">
                    <div className="absolute inset-[26.12%_5.09%_42.72%_46.3%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("9b8aacc399435172")} />
                    </div>
                    <div className="absolute bottom-[3.44%] left-[2.41%] right-1/2 top-[51.49%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("0ac2c3f772281183")} />
                    </div>
                    <div className="absolute inset-[50.75%_7.18%_2.24%_32.37%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("3776341336b6675f")} />
                    </div>
                    <div className="absolute inset-[21.46%_57.18%_47.01%_9.03%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("38385f4bc719f9aa")} />
                    </div>
                    <div className="absolute inset-[20.9%_40.26%_43.28%_27.78%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("ca81b175435226ca")} />
                    </div>
                    <div className="absolute inset-[5.6%_29.44%_70.15%_42.59%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("b07b6830c54435a8")} />
                    </div>
                    <div className="absolute inset-[2.12%_23.48%_85.82%_42.59%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("6d5efbdebf5fc840")} />
                    </div>
                    <div className="absolute inset-[26.41%_2.96%_36.45%_40.41%]">
                      <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("0588fb9bc4a64db5")} />
                    </div>
                  </div>
                </div>
              </div>
              <Moving className="absolute h-[27.9px] left-[38.7px] top-[29.7px] w-[21.6px]" m={M["15:8563"]}>
                <div className="absolute h-[27.9px] left-0 top-0 w-[21.6px]">
                  <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("ead727761bd0b2c8")} />
                </div>
                <Moving className="absolute h-[27px] left-[0.9px] top-[19.8px] w-[18px]" m={M["15:8567"]}>
                  <div className="absolute h-[27px] left-0 top-0 w-[18px]">
                    <img alt="" className="absolute block inset-0 max-w-none size-full" src={art("aff2f8fca078d44c")} />
                  </div>
                </Moving>
              </Moving>
            </Moving>
          </Moving>
        
    </Stage>
  );
}
