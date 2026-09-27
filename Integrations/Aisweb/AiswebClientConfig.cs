using System.ComponentModel.DataAnnotations;

namespace chart_br.Integrations.Aisweb;

public class AiswebClientConfig
{
    [Range(1, 300)]
    public int TimeoutSeconds { get; set; } = 20;

    [Required]
    public string BaseUrl { get; set; } = string.Empty;
    [Required]
    public string ApiKey { get; set; } = string.Empty;
    [Required]
    public string ApiPass { get; set; } = string.Empty;
}
