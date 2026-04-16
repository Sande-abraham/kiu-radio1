export const SCHOOLS_DATA = {
  'SOMAC': {
    name: 'School of Mathematics and Computing',
    departments: {
      'IT': {
        name: 'Information Technology',
        courses: ['Introduction to IT', 'Web Development', 'Database Systems', 'Network Security']
      },
      'CS': {
        name: 'Computer Science',
        courses: ['Data Structures', 'Algorithms', 'Operating Systems', 'Artificial Intelligence']
      },
      'MATH': {
        name: 'Mathematics',
        courses: ['Calculus I', 'Linear Algebra', 'Discrete Mathematics', 'Statistics']
      }
    }
  },
  'LAW': {
    name: 'School of Law',
    departments: {
      'CIVIL': {
        name: 'Civil Law',
        courses: ['Contract Law', 'Tort Law', 'Family Law', 'Property Law']
      },
      'CRIMINAL': {
        name: 'Criminal Law',
        courses: ['Criminal Procedure', 'Evidence', 'Criminology', 'Human Rights']
      }
    }
  },
  'SEM': {
    name: 'School of Economics and Management',
    departments: {
      'ECON': {
        name: 'Economics',
        courses: ['Microeconomics', 'Macroeconomics', 'Econometrics', 'Development Economics']
      },
      'BBA': {
        name: 'Business Administration',
        courses: ['Accounting', 'Marketing', 'Human Resource Management', 'Entrepreneurship']
      }
    }
  },
  'STEM': {
    name: 'School of Science, Technology, Engineering and Math',
    departments: {
      'CIVIL_ENG': {
        name: 'Civil Engineering',
        courses: ['Structural Analysis', 'Fluid Mechanics', 'Surveying', 'Geotechnical Engineering']
      },
      'ELEC_ENG': {
        name: 'Electrical Engineering',
        courses: ['Circuit Theory', 'Digital Electronics', 'Control Systems', 'Power Systems']
      }
    }
  }
};

export type SchoolId = keyof typeof SCHOOLS_DATA;
export type DeptId<S extends SchoolId> = keyof typeof SCHOOLS_DATA[S]['departments'];
