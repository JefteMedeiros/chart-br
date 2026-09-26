using System.ComponentModel.DataAnnotations;

namespace chart_br.Utils;

public class AiswebOptions
{
    [Range(1, 300)]
    public int TimeoutSeconds { get; set; } = 20;

    [Required]
    public string BaseUrl { get; set; }
    [Required]
    public string ApiKey { get; set; }
    [Required]
    public string ApiPass { get; set; }
}
