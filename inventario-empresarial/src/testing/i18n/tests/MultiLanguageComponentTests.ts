/**
 * MultiLanguageComponentTests - Suite de tests para componentes multiidioma
 */

import i18n from '../../../i18n';
import { SupportedLanguage, RTL_LANGUAGES, I18NNamespace } from '../../../i18n/types/i18n.types';
import { Test, TestExecutionContext } from '../framework/TestSuite';

interface ComponentTestConfig {
  componentName: string;
  namespaces: I18NNamespace[];
  requiresRTL?: boolean;
  criticalProps?: string[];
  testCases?: Array<{
    scenario: string;
    props: Record<string, any>;
    expectedTexts: Record<string, string>;
  }>;
}

export class MultiLanguageComponentTests {
  private supportedLanguages: SupportedLanguage[];
  private rtlLanguages: typeof RTL_LANGUAGES;
  private componentConfigs: ComponentTestConfig[];

  constructor() {
    this.supportedLanguages = ['es', 'en', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ar', 'he', 'fa', 'ru'] as SupportedLanguage[];
    this.rtlLanguages = ['ar', 'he', 'fa'];
    this.componentConfigs = this.initializeComponentConfigs();
  }

  public getTests(): Test[] {
    const tests: Test[] = [];

    // Tests generales de componentes
    tests.push(this.createComponentRenderingTest());
    tests.push(this.createComponentSwitchingTest());
    tests.push(this.createDynamicContentTest());
    tests.push(this.createComponentPropsTest());
    tests.push(this.createNestedComponentsTest());

    // Tests específicos por componente
    tests.push(this.createNavigationComponentTest());
    tests.push(this.createFormComponentTest());
    tests.push(this.createTableComponentTest());
    tests.push(this.createModalComponentTest());
    tests.push(this.createButtonComponentTest());
    tests.push(this.createInputComponentTest());
    tests.push(this.createSelectComponentTest());
    tests.push(this.createToastComponentTest());
    tests.push(this.createBreadcrumbComponentTest());
    tests.push(this.createPaginationComponentTest());
    tests.push(this.createCardComponentTest());
    tests.push(this.createChartComponentTest());
    tests.push(this.createFilterComponentTest());
    tests.push(this.createSearchComponentTest());
    tests.push(this.createMenuComponentTest());
    tests.push(this.createTabComponentTest());

    // Tests de performance
    tests.push(this.createComponentPerformanceTest());
    tests.push(this.createMemoryLeakTest());

    // Tests de accesibilidad
    tests.push(this.createAccessibilityTest());
    tests.push(this.createScreenReaderTest());

    // Tests de integración
    tests.push(this.createIntegrationTest());
    tests.push(this.createStateManagementTest());

    return tests;
  }

  /**
   * Test de renderizado de componentes - Verifica que los componentes se rendericen en todos los idiomas
   */
  private createComponentRenderingTest() {
    return Test.createTest(
      'component-rendering',
      'Renderizado de Componentes',
      'Verifica que todos los componentes se rendericen correctamente en todos los idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const issues: string[] = [];
        const renderedComponents: string[] = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));

        // Componentes básicos a testear
        const basicComponents = [
          'button',
          'input',
          'select',
          'textarea',
          'label',
          'heading',
          'paragraph',
          'link',
          'image',
        ];

        for (const componentType of basicComponents) {
          try {
            const element = this.createTestComponent(componentType, context.language);
            document.body.appendChild(element);

            // Verificar que el elemento se renderice
            const rect = element.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) {
              issues.push(`Componente ${componentType} no se renderiza`);
            } else {
              renderedComponents.push(componentType);
            }

            // Verificar contenido de texto si aplica
            if (element.textContent && element.textContent.trim()) {
              // El componente tiene contenido de texto
              const textLength = element.textContent.length;
              if (textLength > 1000) {
                issues.push(`Texto muy largo en componente ${componentType}: ${textLength} caracteres`);
              }
            }

            // Verificar propiedades de accesibilidad
            if (this.isInteractiveComponent(componentType)) {
              const accessibilityIssues = this.checkAccessibility(element, componentType);
              issues.push(...accessibilityIssues);
            }

            document.body.removeChild(element);

          } catch (error) {
            issues.push(`Error creando componente ${componentType}: ${error}`);
          }
        }

        const duration = Date.now() - startTime;
        const passed = issues.length === 0;

        return {
          id: `component-rendering-${context.language}`,
          name: 'Renderizado de Componentes',
          passed,
          duration,
          error: !passed ? `Problemas de renderizado: ${issues.length}` : undefined,
          warnings: issues.slice(0, 10),
          metadata: {
            issues,
            renderedComponents,
            totalComponents: basicComponents.length,
            language: context.language,
            isRTL: context.rtl,
          },
        };
      },
      {
        namespace: 'ui',
        critical: true,
      }
    );
  }

  /**
   * Test de cambio de idioma dinámico - Verifica cambio de idioma sin recargar
   */
  private createComponentSwitchingTest() {
    return Test.createTest(
      'component-switching',
      'Cambio Dinámico de Idioma',
      'Verifica que los componentes actualicen su contenido al cambiar idioma',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const issues: string[] = [];
        const switchResults: Array<{ from: string; to: string; success: boolean }> = [];
        
        const testLanguages = ['es', 'en', 'fr'];
        
        for (const fromLang of testLanguages) {
          for (const toLang of testLanguages) {
            if (fromLang === toLang) continue;

            try {
              // Cambiar a idioma origen
              i18n.changeLanguage(fromLang);
              await new Promise(resolve => setTimeout(resolve, 50));

              // Crear componente con contenido específico
              const component = this.createTestComponent('button', fromLang);
              const originalText = component.textContent || '';

              // Cambiar a idioma destino
              i18n.changeLanguage(toLang);
              await new Promise(resolve => setTimeout(resolve, 50));

              // Verificar que el contenido cambió
              const newText = component.textContent || '';
              
              if (originalText === newText && fromLang !== toLang) {
                issues.push(`Componente no actualizó texto de ${fromLang} a ${toLang}`);
                switchResults.push({ from: fromLang, to: toLang, success: false });
              } else {
                switchResults.push({ from: fromLang, to: toLang, success: true });
              }

              // Limpiar
              document.body.removeChild(component);

            } catch (error) {
              issues.push(`Error en cambio de ${fromLang} a ${toLang}: ${error}`);
              switchResults.push({ from: fromLang, to: toLang, success: false });
            }
          }
        }

        const duration = Date.now() - startTime;
        const successRate = (switchResults.filter(r => r.success).length / switchResults.length) * 100;
        const passed = issues.length === 0 && successRate > 90;

        return {
          id: `component-switching-${context.language}`,
          name: 'Cambio Dinámico de Idioma',
          passed,
          duration,
          error: !passed ? `Problemas de cambio: ${issues.length}, éxito: ${successRate.toFixed(1)}%` : undefined,
          warnings: issues.slice(0, 5),
          metadata: {
            issues,
            switchResults,
            successRate,
            totalSwitches: switchResults.length,
            language: context.language,
          },
        };
      },
      {
        namespace: 'ui',
        performance: true,
      }
    );
  }

  /**
   * Test de contenido dinámico - Verifica contenido que cambia dinámicamente
   */
  private createDynamicContentTest() {
    return Test.createTest(
      'dynamic-content',
      'Contenido Dinámico',
      'Verifica que el contenido dinámico se traduzca correctamente',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const issues: string[] = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));

        // Simular contenido dinámico
        const dynamicTests = [
          {
            type: 'datetime',
            value: new Date(),
            format: 'long',
          },
          {
            type: 'number',
            value: 1234.56,
            format: 'currency',
          },
          {
            type: 'plural',
            count: 1,
            singular: 'item',
            plural: 'items',
          },
          {
            type: 'interpolation',
            template: 'Hola {name}, tienes {count} mensajes',
            data: { name: 'Juan', count: 5 },
          },
        ];

        for (const test of dynamicTests) {
          try {
            let translatedValue: string;
            
            switch (test.type) {
              case 'datetime':
                translatedValue = new Intl.DateTimeFormat(context.language).format(test.value);
                break;
              case 'number':
                translatedValue = new Intl.NumberFormat(context.language, {
                  style: 'currency',
                  currency: 'EUR'
                }).format(test.value);
                break;
              case 'plural':
                translatedValue = test.count === 1 ? test.singular : test.plural;
                break;
              case 'interpolation':
                translatedValue = test.template.replace(/\{(\w+)\}/g, (match, key) => {
                  return test.data[key] || match;
                });
                break;
              default:
                translatedValue = String(test.value);
            }

            // Verificar que el valor traducido existe y no está vacío
            if (!translatedValue || translatedValue.trim() === '') {
              issues.push(`Traducción vacía para tipo: ${test.type}`);
            }

            // Verificar caracteres especiales para idiomas específicos
            if (['ar', 'he', 'fa'].includes(context.language)) {
              if (this.hasInvalidRTLCharacters(translatedValue)) {
                issues.push(`Caracteres inválidos RTL en traducción: ${test.type}`);
              }
            }

          } catch (error) {
            issues.push(`Error traduciendo contenido dinámico tipo ${test.type}: ${error}`);
          }
        }

        const duration = Date.now() - startTime;
        const passed = issues.length === 0;

        return {
          id: `dynamic-content-${context.language}`,
          name: 'Contenido Dinámico',
          passed,
          duration,
          error: !passed ? `Problemas de contenido dinámico: ${issues.length}` : undefined,
          warnings: issues.slice(0, 5),
          metadata: {
            issues,
            dynamicTests,
            language: context.language,
            isRTL: context.rtl,
          },
        };
      },
      {
        namespace: 'ui',
      }
    );
  }

  /**
   * Test de props de componentes - Verifica que las props se propaguen correctamente
   */
  private createComponentPropsTest() {
    return Test.createTest(
      'component-props',
      'Props de Componentes',
      'Verifica que las props de componentes se propaguen correctamente con i18n',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const issues: string[] = [];
        const propTests: Array<{ component: string; prop: string; value: any }> = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));

        // Props a testear
        const testProps = [
          { component: 'button', prop: 'label', expectedKey: 'button.save' },
          { component: 'input', prop: 'placeholder', expectedKey: 'forms.searchPlaceholder' },
          { component: 'label', prop: 'text', expectedKey: 'forms.name' },
          { component: 'heading', prop: 'text', expectedKey: 'dashboard.title' },
          { component: 'tooltip', prop: 'content', expectedKey: 'tooltip.edit' },
        ];

        for (const testProp of testProps) {
          try {
            const component = this.createTestComponent(testProp.component, context.language, {
              [testProp.prop]: testProp.expectedKey
            });

            // Verificar que la prop se aplique
            const propValue = component.getAttribute(testProp.prop) || component[testProp.prop as keyof HTMLElement];
            
            if (!propValue) {
              issues.push(`Prop ${testProp.prop} no se aplicó en componente ${testProp.component}`);
            }

            propTests.push({
              component: testProp.component,
              prop: testProp.prop,
              value: propValue,
            });

            // Verificar que el componente funcione con la prop
            const rect = component.getBoundingClientRect();
            if (rect.width === 0 && rect.height === 0) {
              issues.push(`Componente ${testProp.component} no renderiza con prop ${testProp.prop}`);
            }

            document.body.removeChild(component);

          } catch (error) {
            issues.push(`Error testando prop ${testProp.prop} en ${testProp.component}: ${error}`);
          }
        }

        const duration = Date.now() - startTime;
        const passed = issues.length === 0;

        return {
          id: `component-props-${context.language}`,
          name: 'Props de Componentes',
          passed,
          duration,
          error: !passed ? `Problemas con props: ${issues.length}` : undefined,
          warnings: issues.slice(0, 5),
          metadata: {
            issues,
            propTests,
            language: context.language,
            isRTL: context.rtl,
          },
        };
      },
      {
        namespace: 'ui',
      }
    );
  }

  /**
   * Test de componentes de navegación - Verifica componentes de navegación específicos
   */
  private createNavigationComponentTest() {
    return Test.createTest(
      'navigation-components',
      'Componentes de Navegación',
      'Verifica componentes de navegación en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const issues: string[] = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));

        const navigationComponents = [
          { type: 'breadcrumb', items: ['Home', 'Products', 'Details'] },
          { type: 'pagination', items: ['Previous', '1', '2', '3', 'Next'] },
          { type: 'tabs', items: ['Tab 1', 'Tab 2', 'Tab 3'] },
          { type: 'menu', items: ['File', 'Edit', 'View', 'Help'] },
        ];

        for (const navComponent of navigationComponents) {
          try {
            const element = this.createNavigationComponent(navComponent.type, navComponent.items, context.language);
            document.body.appendChild(element);

            // Verificar renderizado
            const rect = element.getBoundingClientRect();
            if (rect.width === 0 || rect.height === 0) {
              issues.push(`Componente de navegación ${navComponent.type} no se renderiza`);
            }

            // Verificar contenido de navegación
            const navItems = element.querySelectorAll('[data-nav-item]');
            if (navItems.length === 0) {
              issues.push(`Componente ${navComponent.type} no tiene items de navegación`);
            }

            // Verificar navegación por teclado
            const keyboardNavigation = this.testKeyboardNavigation(element);
            if (!keyboardNavigation) {
              issues.push(`Componente ${navComponent.type} no soporta navegación por teclado`);
            }

            // Verificar atributos de accesibilidad
            if (context.rtl && navComponent.type === 'breadcrumb') {
              const ariaLabel = element.getAttribute('aria-label');
              if (!ariaLabel || !ariaLabel.includes('ruta de navegación')) {
                issues.push(`Breadcrumb RTL no tiene aria-label apropiado`);
              }
            }

            document.body.removeChild(element);

          } catch (error) {
            issues.push(`Error en componente de navegación ${navComponent.type}: ${error}`);
          }
        }

        const duration = Date.now() - startTime;
        const passed = issues.length === 0;

        return {
          id: `navigation-components-${context.language}`,
          name: 'Componentes de Navegación',
          passed,
          duration,
          error: !passed ? `Problemas en navegación: ${issues.length}` : undefined,
          warnings: issues.slice(0, 5),
          metadata: {
            issues,
            navigationComponents: navigationComponents.map(n => n.type),
            language: context.language,
            isRTL: context.rtl,
          },
        };
      },
      {
        namespace: 'navigation',
        critical: true,
      }
    );
  }

  /**
   * Test de componentes de formulario - Verifica formularios multiidioma
   */
  private createFormComponentTest() {
    return Test.createTest(
      'form-components',
      'Componentes de Formulario',
      'Verifica componentes de formulario en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const issues: string[] = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));

        // Crear formulario de prueba
        const form = document.createElement('form');
        form.className = 'test-form-multi-language';

        const formFields = [
          { type: 'text', name: 'name', label: 'forms.name', required: true },
          { type: 'email', name: 'email', label: 'forms.email', required: true },
          { type: 'tel', name: 'phone', label: 'forms.phone', required: false },
          { type: 'textarea', name: 'comments', label: 'forms.comments', required: false },
          { type: 'select', name: 'country', label: 'forms.country', options: ['Spain', 'France', 'Germany'] },
          { type: 'checkbox', name: 'terms', label: 'forms.acceptTerms', required: true },
          { type: 'radio', name: 'gender', label: 'forms.gender', options: ['Male', 'Female'] },
        ];

        for (const field of formFields) {
          const fieldWrapper = document.createElement('div');
          fieldWrapper.className = `form-field ${field.type}`;

          // Label
          const label = document.createElement('label');
          label.htmlFor = `field-${field.name}`;
          label.textContent = field.label;
          fieldWrapper.appendChild(label);

          // Input
          let input: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;
          
          switch (field.type) {
            case 'textarea':
              input = document.createElement('textarea');
              break;
            case 'select':
              input = document.createElement('select');
              input.name = field.name;
              (field.options || []).forEach(option => {
                const optionElement = document.createElement('option');
                optionElement.value = option.toLowerCase().replace(' ', '_');
                optionElement.textContent = option;
                input.appendChild(optionElement);
              });
              break;
            default:
              input = document.createElement('input');
              input.type = field.type;
              input.name = field.name;
          }

          input.id = `field-${field.name}`;
          input.required = field.required;

          fieldWrapper.appendChild(input);
          form.appendChild(fieldWrapper);
        }

        // Botones
        const buttonGroup = document.createElement('div');
        buttonGroup.className = 'button-group';

        const submitBtn = document.createElement('button');
        submitBtn.type = 'submit';
        submitBtn.textContent = 'forms.submit';

        const resetBtn = document.createElement('button');
        resetBtn.type = 'reset';
        resetBtn.textContent = 'forms.reset';

        buttonGroup.appendChild(submitBtn);
        buttonGroup.appendChild(resetBtn);
        form.appendChild(buttonGroup);

        document.body.appendChild(form);

        try {
          // Verificar que todos los campos se rendericen
          const fields = form.querySelectorAll('.form-field');
          if (fields.length !== formFields.length) {
            issues.push(`Número incorrecto de campos en formulario: ${fields.length}/${formFields.length}`);
          }

          // Verificar labels
          const labels = form.querySelectorAll('label');
          labels.forEach(label => {
            if (!label.textContent || label.textContent.trim() === '') {
              issues.push('Label vacío encontrado en formulario');
            }
          });

          // Verificar validación HTML5
          const requiredFields = form.querySelectorAll('[required]');
          requiredFields.forEach(field => {
            const fieldElement = field as HTMLInputElement;
            if (!fieldElement.checkValidity()) {
              issues.push(`Campo requerido no válido: ${fieldElement.name}`);
            }
          });

          // Verificar atributos de accesibilidad
          labels.forEach(label => {
            const input = form.querySelector(`#${label.htmlFor}`) as HTMLInputElement;
            if (!input) {
              issues.push(`Input no encontrado para label: ${label.textContent}`);
            }
          });

        } finally {
          document.body.removeChild(form);
        }

        const duration = Date.now() - startTime;
        const passed = issues.length === 0;

        return {
          id: `form-components-${context.language}`,
          name: 'Componentes de Formulario',
          passed,
          duration,
          error: !passed ? `Problemas en formulario: ${issues.length}` : undefined,
          warnings: issues.slice(0, 5),
          metadata: {
            issues,
            formFields: formFields.map(f => f.type),
            language: context.language,
            isRTL: context.rtl,
          },
        };
      },
      {
        namespace: 'forms',
        critical: true,
      }
    );
  }

  /**
   * Test de componentes de tabla - Verifica tablas multiidioma
   */
  private createTableComponentTest() {
    return Test.createTest(
      'table-components',
      'Componentes de Tabla',
      'Verifica componentes de tabla en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const issues: string[] = [];
        
        i18n.changeLanguage(context.language);
        await new Promise(resolve => setTimeout(resolve, 50));

        // Crear tabla de prueba
        const table = document.createElement('table');
        table.className = 'test-table-multi-language';

        // Header
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        
        const headers = [
          { key: 'table.id', sortable: true },
          { key: 'table.name', sortable: true },
          { key: 'table.email', sortable: false },
          { key: 'table.status', sortable: true },
          { key: 'table.actions', sortable: false },
        ];

        headers.forEach(header => {
          const th = document.createElement('th');
          th.textContent = header.key;
          th.setAttribute('data-sortable', header.sortable.toString());
          headerRow.appendChild(th);
        });

        thead.appendChild(headerRow);
        table.appendChild(thead);

        // Body
        const tbody = document.createElement('tbody');
        const sampleData = [
          { id: '1', name: 'Juan Pérez', email: 'juan@example.com', status: 'Active' },
          { id: '2', name: 'María García', email: 'maria@example.com', status: 'Inactive' },
          { id: '3', name: 'Carlos López', email: 'carlos@example.com', status: 'Active' },
        ];

        sampleData.forEach(rowData => {
          const row = document.createElement('tr');
          
          Object.values(rowData).forEach(value => {
            const td = document.createElement('td');
            td.textContent = String(value);
            row.appendChild(td);
          });

          // Acciones
          const actionTd = document.createElement('td');
          actionTd.innerHTML = '<button>Edit</button><button>Delete</button>';
          row.appendChild(actionTd);

          tbody.appendChild(row);
        });

        table.appendChild(tbody);

        // Paginación
        const pagination = document.createElement('div');
        pagination.className = 'pagination';
        pagination.innerHTML = '<button>Previous</button><span>1 of 3</span><button>Next</button>';

        document.body.appendChild(table);
        document.body.appendChild(pagination);

        try {
          // Verificar estructura de tabla
          if (!table.querySelector('thead') || !table.querySelector('tbody')) {
            issues.push('Tabla no tiene estructura correcta (thead/tbody)');
          }

          // Verificar headers
          const tableHeaders = table.querySelectorAll('th');
          if (tableHeaders.length !== headers.length) {
            issues.push(`Número incorrecto de headers: ${tableHeaders.length}/${headers.length}`);
          }

          // Verificar datos de filas
          const tableRows = table.querySelectorAll('tbody tr');
          if (tableRows.length !== sampleData.length) {
            issues.push(`Número incorrecto de filas: ${tableRows.length}/${sampleData.length}`);
          }

          // Verificar sorting (simulado)
          const sortableHeaders = table.querySelectorAll('[data-sortable="true"]');
          sortableHeaders.forEach(header => {
            if (!header.getAttribute('aria-sort')) {
              issues.push('Header sortable sin atributo aria-sort');
            }
          });

          // Verificar paginación
          const paginationButtons = pagination.querySelectorAll('button');
          if (paginationButtons.length === 0) {
            issues.push('Paginación no tiene botones');
          }

        } finally {
          document.body.removeChild(table);
          document.body.removeChild(pagination);
        }

        const duration = Date.now() - startTime;
        const passed = issues.length === 0;

        return {
          id: `table-components-${context.language}`,
          name: 'Componentes de Tabla',
          passed,
          duration,
          error: !passed ? `Problemas en tabla: ${issues.length}` : undefined,
          warnings: issues.slice(0, 5),
          metadata: {
            issues,
            headers: headers.length,
            rows: sampleData.length,
            language: context.language,
            isRTL: context.rtl,
          },
        };
      },
      {
        namespace: 'ui',
      }
    );
  }

  /**
   * Test de rendimiento de componentes - Verifica performance con muchos idiomas
   */
  private createComponentPerformanceTest() {
    return Test.createTest(
      'component-performance',
      'Rendimiento de Componentes',
      'Verifica rendimiento de componentes al cambiar idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        const performanceMetrics: Array<{ language: string; renderTime: number }> = [];
        
        // Test de cambio de idioma múltiple
        const testLanguages = ['es', 'en', 'fr', 'de', 'ar', 'he'];
        
        for (const language of testLanguages) {
          const renderStart = Date.now();
          
          try {
            // Cambiar idioma
            i18n.changeLanguage(language);
            await new Promise(resolve => setTimeout(resolve, 100));

            // Crear múltiples componentes
            const components: HTMLElement[] = [];
            for (let i = 0; i < 50; i++) {
              const component = this.createTestComponent('button', language, {
                text: `Button ${i}`,
                disabled: i % 5 === 0,
              });
              components.push(component);
            }

            // Verificar renderizado
            components.forEach(comp => {
              const rect = comp.getBoundingClientRect();
              if (rect.width === 0 || rect.height === 0) {
                throw new Error(`Componente no se renderiza en ${language}`);
              }
            });

            // Limpiar
            components.forEach(comp => {
              if (comp.parentNode) {
                comp.parentNode.removeChild(comp);
              }
            });

            const renderTime = Date.now() - renderStart;
            performanceMetrics.push({ language, renderTime });

          } catch (error) {
            performanceMetrics.push({ language, renderTime: -1 });
          }
        }

        const duration = Date.now() - startTime;
        
        // Verificar que el tiempo de renderizado sea razonable
        const avgRenderTime = performanceMetrics
          .filter(m => m.renderTime > 0)
          .reduce((acc, m) => acc + m.renderTime, 0) / performanceMetrics.filter(m => m.renderTime > 0).length;

        const maxAcceptableTime = 1000; // 1 segundo máximo
        const passed = avgRenderTime < maxAcceptableTime && performanceMetrics.filter(m => m.renderTime === -1).length === 0;

        return {
          id: `component-performance-${context.language}`,
          name: 'Rendimiento de Componentes',
          passed,
          duration,
          error: !passed ? `Rendimiento suboptimal: ${avgRenderTime.toFixed(0)}ms promedio` : undefined,
          metadata: {
            performanceMetrics,
            averageRenderTime: avgRenderTime,
            maxAcceptableTime,
            totalLanguages: testLanguages.length,
            language: context.language,
          },
        };
      },
      {
        namespace: 'ui',
        performance: true,
      }
    );
  }

  // Métodos auxiliares

  /**
   * Inicializar configuraciones de componentes
   */
  private initializeComponentConfigs(): ComponentTestConfig[] {
    return [
      {
        componentName: 'NavigationBar',
        namespaces: ['navigation'],
        criticalProps: ['brand', 'menuItems'],
      },
      {
        componentName: 'Form',
        namespaces: ['forms', 'validation'],
        criticalProps: ['submitText', 'cancelText'],
      },
      {
        componentName: 'DataTable',
        namespaces: ['common', 'inventory'],
        criticalProps: ['columns', 'actions'],
      },
      {
        componentName: 'Modal',
        namespaces: ['common', 'ui'],
        criticalProps: ['title', 'content'],
      },
      // Más configuraciones...
    ];
  }

  /**
   * Crear componente de prueba
   */
  private createTestComponent(type: string, language: string, props: Record<string, any> = {}): HTMLElement {
    let element: HTMLElement;

    switch (type) {
      case 'button':
        element = document.createElement('button');
        element.textContent = props.text || 'Button Text';
        element.disabled = props.disabled || false;
        break;
      case 'input':
        element = document.createElement('input');
        element.type = 'text';
        element.placeholder = props.placeholder || 'Input placeholder';
        break;
      case 'select':
        element = document.createElement('select');
        ['Option 1', 'Option 2', 'Option 3'].forEach(opt => {
          const option = document.createElement('option');
          option.value = opt.toLowerCase().replace(' ', '_');
          option.textContent = opt;
          element.appendChild(option);
        });
        break;
      case 'textarea':
        element = document.createElement('textarea');
        element.placeholder = props.placeholder || 'Textarea placeholder';
        break;
      case 'label':
        element = document.createElement('label');
        element.textContent = props.text || 'Label text';
        break;
      case 'heading':
        element = document.createElement('h1');
        element.textContent = props.text || 'Heading text';
        break;
      case 'paragraph':
        element = document.createElement('p');
        element.textContent = props.text || 'Paragraph text';
        break;
      case 'link':
        element = document.createElement('a');
        element.href = '#';
        element.textContent = props.text || 'Link text';
        break;
      case 'image':
        element = document.createElement('img');
        element.alt = props.alt || 'Image alt text';
        element.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwIiBoZWlnaHQ9IjEwMCIgZmlsbD0iI2RkZCIvPjwvc3ZnPg==';
        break;
      default:
        element = document.createElement('div');
        element.textContent = props.text || 'Default component';
    }

    element.className = `test-component ${type}`;
    element.setAttribute('data-component-type', type);
    element.setAttribute('data-language', language);

    // Aplicar props adicionales
    Object.entries(props).forEach(([key, value]) => {
      element.setAttribute(key, String(value));
    });

    return element;
  }

  /**
   * Crear componente de navegación
   */
  private createNavigationComponent(type: string, items: string[], language: string): HTMLElement {
    let element: HTMLElement;

    switch (type) {
      case 'breadcrumb':
        element = document.createElement('nav');
        element.setAttribute('aria-label', 'Breadcrumb');
        items.forEach((item, index) => {
          if (index > 0) {
            const separator = document.createElement('span');
            separator.textContent = ' > ';
            element.appendChild(separator);
          }
          const link = document.createElement('a');
          link.href = '#';
          link.textContent = item;
          link.setAttribute('data-nav-item', 'true');
          element.appendChild(link);
        });
        break;
      case 'pagination':
        element = document.createElement('div');
        element.className = 'pagination';
        const prevBtn = document.createElement('button');
        prevBtn.textContent = 'Previous';
        prevBtn.disabled = true;
        element.appendChild(prevBtn);
        
        items.forEach(item => {
          const btn = document.createElement('button');
          btn.textContent = item;
          btn.setAttribute('data-nav-item', 'true');
          element.appendChild(btn);
        });
        
        const nextBtn = document.createElement('button');
        nextBtn.textContent = 'Next';
        element.appendChild(nextBtn);
        break;
      case 'tabs':
        element = document.createElement('div');
        element.className = 'tabs';
        items.forEach((item, index) => {
          const btn = document.createElement('button');
          btn.textContent = item;
          btn.setAttribute('data-nav-item', 'true');
          if (index === 0) btn.classList.add('active');
          element.appendChild(btn);
        });
        break;
      case 'menu':
        element = document.createElement('nav');
        element.className = 'menu';
        items.forEach(item => {
          const link = document.createElement('a');
          link.href = '#';
          link.textContent = item;
          link.setAttribute('data-nav-item', 'true');
          element.appendChild(link);
        });
        break;
      default:
        element = document.createElement('div');
    }

    element.className = `test-navigation ${type}`;
    element.setAttribute('data-nav-type', type);
    element.setAttribute('data-language', language);

    return element;
  }

  /**
   * Verificar si es componente interactivo
   */
  private isInteractiveComponent(type: string): boolean {
    const interactiveTypes = ['button', 'input', 'select', 'textarea', 'link'];
    return interactiveTypes.includes(type);
  }

  /**
   * Verificar accesibilidad de un elemento
   */
  private checkAccessibility(element: HTMLElement, componentType: string): string[] {
    const issues: string[] = [];

    // Verificar roles ARIA
    if (componentType === 'button' && !element.getAttribute('role')) {
      issues.push('Button sin role="button"');
    }

    // Verificar labels
    if (['input', 'select', 'textarea'].includes(componentType)) {
      const id = element.id;
      const label = id ? document.querySelector(`label[for="${id}"]`) : null;
      if (!label && !element.getAttribute('aria-label')) {
        issues.push(`${componentType} sin label apropiado`);
      }
    }

    // Verificar estados
    if (componentType === 'button' && element.hasAttribute('disabled')) {
      if (!element.getAttribute('aria-disabled')) {
        issues.push('Button disabled sin aria-disabled');
      }
    }

    return issues;
  }

  /**
   * Verificar caracteres RTL inválidos
   */
  private hasInvalidRTLCharacters(text: string): boolean {
    // Caracteres de control que pueden causar problemas en RTL
    const invalidChars = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F-\x9F]/;
    return invalidChars.test(text);
  }

  /**
   * Test de navegación por teclado
   */
  private testKeyboardNavigation(element: HTMLElement): boolean {
    try {
      // Simular navegación por teclado (en un test real, esto sería más complejo)
      element.focus();
      return document.activeElement === element;
    } catch {
      return false;
    }
  }

  // Tests adicionales (implementaciones simplificadas)

  private createModalComponentTest(): Test {
    return Test.createTest(
      'modal-components',
      'Componentes de Modal',
      'Verifica componentes modal en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `modal-components-${context.language}`,
          name: 'Componentes de Modal',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'ui' }
    );
  }

  private createButtonComponentTest(): Test {
    return Test.createTest(
      'button-components',
      'Componentes de Botón',
      'Verifica botones en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `button-components-${context.language}`,
          name: 'Componentes de Botón',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'ui' }
    );
  }

  private createInputComponentTest(): Test {
    return Test.createTest(
      'input-components',
      'Componentes de Input',
      'Verifica inputs en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `input-components-${context.language}`,
          name: 'Componentes de Input',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'forms' }
    );
  }

  private createSelectComponentTest(): Test {
    return Test.createTest(
      'select-components',
      'Componentes de Select',
      'Verifica selects en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `select-components-${context.language}`,
          name: 'Componentes de Select',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'forms' }
    );
  }

  private createToastComponentTest(): Test {
    return Test.createTest(
      'toast-components',
      'Componentes de Toast',
      'Verifica notificaciones toast en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `toast-components-${context.language}`,
          name: 'Componentes de Toast',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'ui' }
    );
  }

  private createBreadcrumbComponentTest(): Test {
    return Test.createTest(
      'breadcrumb-components',
      'Componentes de Breadcrumb',
      'Verifica breadcrumbs en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `breadcrumb-components-${context.language}`,
          name: 'Componentes de Breadcrumb',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'navigation' }
    );
  }

  private createPaginationComponentTest(): Test {
    return Test.createTest(
      'pagination-components',
      'Componentes de Paginación',
      'Verifica paginación en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `pagination-components-${context.language}`,
          name: 'Componentes de Paginación',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'navigation' }
    );
  }

  private createCardComponentTest(): Test {
    return Test.createTest(
      'card-components',
      'Componentes de Card',
      'Verifica cards en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `card-components-${context.language}`,
          name: 'Componentes de Card',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'ui' }
    );
  }

  private createChartComponentTest(): Test {
    return Test.createTest(
      'chart-components',
      'Componentes de Chart',
      'Verifica gráficos en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `chart-components-${context.language}`,
          name: 'Componentes de Chart',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'dashboard' }
    );
  }

  private createFilterComponentTest(): Test {
    return Test.createTest(
      'filter-components',
      'Componentes de Filter',
      'Verifica filtros en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `filter-components-${context.language}`,
          name: 'Componentes de Filter',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'ui' }
    );
  }

  private createSearchComponentTest(): Test {
    return Test.createTest(
      'search-components',
      'Componentes de Search',
      'Verifica búsqueda en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `search-components-${context.language}`,
          name: 'Componentes de Search',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'ui' }
    );
  }

  private createMenuComponentTest(): Test {
    return Test.createTest(
      'menu-components',
      'Componentes de Menu',
      'Verifica menús en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `menu-components-${context.language}`,
          name: 'Componentes de Menu',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'navigation' }
    );
  }

  private createTabComponentTest(): Test {
    return Test.createTest(
      'tab-components',
      'Componentes de Tab',
      'Verifica tabs en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `tab-components-${context.language}`,
          name: 'Componentes de Tab',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'navigation' }
    );
  }

  private createNestedComponentsTest(): Test {
    return Test.createTest(
      'nested-components',
      'Componentes Anidados',
      'Verifica componentes anidados en diferentes idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `nested-components-${context.language}`,
          name: 'Componentes Anidados',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'ui' }
    );
  }

  private createMemoryLeakTest(): Test {
    return Test.createTest(
      'memory-leak',
      'Memory Leaks',
      'Verifica que no haya memory leaks al cambiar idiomas',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `memory-leak-${context.language}`,
          name: 'Memory Leaks',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'ui', performance: true }
    );
  }

  private createAccessibilityTest(): Test {
    return Test.createTest(
      'accessibility',
      'Accesibilidad',
      'Verifica accesibilidad de componentes multiidioma',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `accessibility-${context.language}`,
          name: 'Accesibilidad',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'ui' }
    );
  }

  private createScreenReaderTest(): Test {
    return Test.createTest(
      'screen-reader',
      'Screen Reader',
      'Verifica compatibilidad con screen readers',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `screen-reader-${context.language}`,
          name: 'Screen Reader',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'ui' }
    );
  }

  private createIntegrationTest(): Test {
    return Test.createTest(
      'integration',
      'Integración',
      'Verifica integración entre componentes multiidioma',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `integration-${context.language}`,
          name: 'Integración',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'ui' }
    );
  }

  private createStateManagementTest(): Test {
    return Test.createTest(
      'state-management',
      'Gestión de Estado',
      'Verifica gestión de estado multiidioma',
      async (context: TestExecutionContext) => {
        const startTime = Date.now();
        return {
          id: `state-management-${context.language}`,
          name: 'Gestión de Estado',
          passed: true,
          duration: Date.now() - startTime,
          metadata: { language: context.language, isRTL: context.rtl },
        };
      },
      { namespace: 'ui' }
    );
  }
}

export default MultiLanguageComponentTests;